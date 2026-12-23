use super::HighlightRange;
use super::cjk::is_han_char;
use super::parser::{QueryTerm, parse_terms};
use regex::{Match, Regex, RegexBuilder};
use std::collections::HashMap;

/// Letters, digits and accents make up a word; everything else, `_` and `-` included, ends one.
/// Han text has no word separators, so a Han character never extends its neighbour's word.
const WORD: &str = r"[\p{Alphabetic}\p{N}\p{M}--\p{Han}]";
const NOT_WORD: &str = r"[^[\p{Alphabetic}\p{N}\p{M}--\p{Han}]]";

/// Terminal colour codes end in a letter that would otherwise stick to the word they colour.
const COLOUR_CODE: &str = r"\x1b\[[0-9;]*[A-Za-z]";

/// Finds one query term in text: whole words only, unless a `*` opens the word up.
#[derive(Clone)]
pub(super) struct TermMatcher {
    pattern: Regex,
}

impl TermMatcher {
    pub(super) fn new(term: &QueryTerm) -> Option<Self> {
        let mut body = String::new();
        let mut after_space = false;
        for ch in term.text.chars() {
            if ch.is_whitespace() {
                if !after_space {
                    body.push_str(r"\s+");
                }
                after_space = true;
                continue;
            }
            after_space = false;
            if ch == '*' && !term.quoted {
                body.push_str(&format!("(?:{WORD}|_)*"));
            } else {
                body.push_str(&regex::escape(ch.encode_utf8(&mut [0; 4])));
            }
        }
        let bounded = |ch: Option<char>| {
            ch.is_some_and(|ch| {
                (ch.is_alphanumeric() && !is_han_char(ch)) || (ch == '*' && !term.quoted)
            })
        };
        let before = if bounded(term.text.chars().next()) {
            format!("(?:^|{NOT_WORD}|{COLOUR_CODE})")
        } else {
            String::new()
        };
        let after = if bounded(term.text.chars().next_back()) {
            format!("(?:$|{NOT_WORD})")
        } else {
            String::new()
        };
        let pattern = RegexBuilder::new(&format!("{before}({body}){after}"))
            .case_insensitive(true)
            .build()
            .ok()?;
        Some(Self { pattern })
    }

    fn matches_in<'a>(&self, text: &'a str) -> impl Iterator<Item = Match<'a>> {
        let mut offset = 0;
        std::iter::from_fn(move || {
            if offset > text.len() {
                return None;
            }
            let hit = self.pattern.captures_at(text, offset)?.get(1)?;
            offset = hit.end().max(offset + 1);
            while !text.is_char_boundary(offset) {
                offset += 1;
            }
            Some(hit)
        })
    }

    pub(super) fn is_match(&self, text: &str) -> bool {
        self.pattern.is_match(text)
    }
}

#[derive(Clone)]
pub struct Terms {
    matchers: Vec<TermMatcher>,
    groups: Vec<Vec<usize>>,
}

impl Terms {
    pub fn parse(query: &str) -> Self {
        let mut matchers = Vec::new();
        let mut seen: HashMap<(String, bool), usize> = HashMap::new();
        let mut groups = Vec::new();
        for parsed_group in parse_terms(query) {
            let mut group = Vec::with_capacity(parsed_group.len());
            for term in parsed_group {
                let key = (term.text.to_lowercase(), term.quoted);
                if let Some(&idx) = seen.get(&key) {
                    group.push(idx);
                } else if let Some(matcher) = TermMatcher::new(&term) {
                    let idx = matchers.len();
                    matchers.push(matcher);
                    seen.insert(key, idx);
                    group.push(idx);
                }
            }
            if !group.is_empty() {
                groups.push(group);
            }
        }
        Self { matchers, groups }
    }

    pub fn is_empty(&self) -> bool {
        self.groups.is_empty()
    }

    pub fn matches(&self, text: &str) -> bool {
        if self.groups.is_empty() {
            return true;
        }
        self.satisfied_match(text).is_some()
    }

    pub(crate) fn satisfied_match<'a>(&self, text: &'a str) -> Option<Match<'a>> {
        for group in &self.groups {
            let mut earliest: Option<Match<'a>> = None;
            let mut all_matched = true;
            for &idx in group {
                match self.matchers[idx].matches_in(text).next() {
                    Some(hit) => {
                        if earliest.is_none_or(|best| hit.start() < best.start()) {
                            earliest = Some(hit);
                        }
                    }
                    None => {
                        all_matched = false;
                        break;
                    }
                }
            }
            if all_matched && earliest.is_some() {
                return earliest;
            }
        }
        None
    }

    pub fn matched_indices<'a>(&'a self, text: &'a str) -> impl Iterator<Item = usize> + 'a {
        self.matchers
            .iter()
            .enumerate()
            .filter(move |(_, matcher)| matcher.is_match(text))
            .map(|(idx, _)| idx)
    }

    fn first_match<'a>(&self, text: &'a str) -> Option<Match<'a>> {
        self.satisfied_match(text).or_else(|| {
            self.matchers
                .iter()
                .filter_map(|matcher| matcher.matches_in(text).next())
                .min_by_key(|hit| hit.start())
        })
    }
}

pub fn highlights(text: &str, terms: &Terms) -> Vec<HighlightRange> {
    let mut ranges = Vec::new();
    for matcher in &terms.matchers {
        for hit in matcher.matches_in(text) {
            ranges.push(HighlightRange {
                start: text[..hit.start()].encode_utf16().count(),
                end: text[..hit.end()].encode_utf16().count(),
            });
        }
    }
    ranges.sort_by(|a, b| a.start.cmp(&b.start).then(b.end.cmp(&a.end)));
    let mut merged: Vec<HighlightRange> = Vec::new();
    for range in ranges {
        if let Some(last) = merged.last_mut().filter(|last| range.start <= last.end) {
            last.end = last.end.max(range.end);
        } else {
            merged.push(range);
        }
    }
    merged
}

fn slice_utf16_prefix(text: &str, max_units: usize) -> &str {
    let mut units = 0;
    for (idx, ch) in text.char_indices() {
        let len = ch.len_utf16();
        if units + len > max_units {
            return &text[..idx];
        }
        units += len;
    }
    text
}

fn window_start(text: &str, match_start: usize, max_units: usize) -> usize {
    let mut units = 0;
    let mut start = match_start;
    for (idx, ch) in text[..match_start].char_indices().rev() {
        let len = ch.len_utf16();
        if units + len > max_units {
            break;
        }
        units += len;
        start = idx;
    }
    start
}

fn window_end(text: &str, match_end: usize, max_units: usize) -> usize {
    let mut units = 0;
    let mut end = match_end;
    for (offset, ch) in text[match_end..].char_indices() {
        let len = ch.len_utf16();
        if units + len > max_units {
            break;
        }
        units += len;
        end = match_end + offset + ch.len_utf8();
    }
    end
}

pub(crate) fn build_around(
    text: &str,
    hit: Match<'_>,
    terms: &Terms,
) -> (String, Vec<HighlightRange>) {
    let start = window_start(text, hit.start(), 80);
    let end = window_end(text, hit.end(), 80);
    let snippet = format!(
        "{}{}{}",
        if start > 0 { "… " } else { "" },
        &text[start..end],
        if end < text.len() { " …" } else { "" }
    );
    let ranges = highlights(&snippet, terms);
    (snippet, ranges)
}

pub fn build(text: &str, terms: &Terms) -> (String, Vec<HighlightRange>) {
    if terms.is_empty() {
        return (slice_utf16_prefix(text, 180).to_owned(), Vec::new());
    }
    let Some(hit) = terms.first_match(text) else {
        let slice = slice_utf16_prefix(text, 80);
        let snippet = if slice.len() < text.len() {
            format!("{slice} …")
        } else {
            slice.to_owned()
        };
        let ranges = highlights(&snippet, terms);
        return (snippet, ranges);
    };
    build_around(text, hit, terms)
}
