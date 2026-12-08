"""Pure text logic: page quality checks, cleaning, chapter mapping."""
import re
import unicodedata

CHAPTERS = {1: (4, 26), 2: (27, 48), 3: (49, 72), 4: (73, 96), 5: (97, 118), 6: (119, 141)}
MIN_LETTERS = 80
CYR = "А-Яа-яЁёӨөҮү"
# Legacy (non-Unicode) Mongolian font output: Latin-1 symbols inside words
GARBLED = re.compile(rf"[À-ÿ]{{2,}}|(?<=[{CYR}])[À-ÿª º¿¯]+(?=[{CYR}])|(?<=[{CYR}])[À-ÿ]|[\ufffd\ue000-\uf8ff]".replace(" ", ""))


def chapter_of(page: int):
    return next((c for c, (a, b) in CHAPTERS.items() if a <= page <= b), None)


def assess(text: str, image_coverage: float = 0.0) -> list[str]:
    """Return reasons to OCR the page. Empty list means native text is fine."""
    letters = sum(ch.isalpha() for ch in text)
    reasons = []
    if letters == 0:
        reasons.append("no_text")
    elif letters < MIN_LETTERS:
        reasons.append("little_text")
    if GARBLED.search(text):
        reasons.append("garbled_encoding")
    if image_coverage > 0.7 and letters < 400:
        reasons.append("scanned_image")
    return reasons


def has_english(text: str) -> bool:
    return len(re.findall(r"\b[A-Za-z]{3,}\b", text)) >= 3


def clean(text: str) -> str:
    """Whitespace-only cleanup. Words and letters are never corrected."""
    text = unicodedata.normalize("NFC", text).replace("\u00ad", "").replace("\r", "")
    paragraphs = []
    for block in re.split(r"\n\s*\n", text):
        out = ""
        for line in (l.strip() for l in block.split("\n")):
            if not line:
                continue
            if not out:
                out = line
            elif re.match(r"([•▪●–]|\d{1,2}[.)]|[а-я][.)])\s", line):
                out += "\n" + line          # keep list items
            elif re.search(r"\w-$", out):
                out += line                 # keep the hyphen; admin reviews it
            else:
                out += " " + line
        out = re.sub(r"[ \t\u00a0]+", " ", out)
        out = re.sub(r" +([,.;:!?%)»”])", r"\1", out)
        out = re.sub(r"([(«“]) +", r"\1", out)
        if out:
            paragraphs.append(out)
    return "\n\n".join(paragraphs)
