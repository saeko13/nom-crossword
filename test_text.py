from app.text import assess, chapter_of, clean

def test_chapters():
    assert [chapter_of(n) for n in (3, 4, 26, 27, 141, 142)] == [None, 1, 1, 2, 6, None]

def test_quality():
    good = "Өнөөдөр үндэсний соёлыг судална. " * 5
    assert assess(good) == []
    assert assess("") == ["no_text"]
    assert "garbled_encoding" in assess(good + "хүүтэйãýýð")

def test_clean():
    assert clean("Өв  соёл ,\nүнэ цэн\n\nХоёр дахь") == "Өв соёл, үнэ цэн\n\nХоёр дахь"
    assert clean("худалдах-\nхудалдан") == "худалдах-худалдан"
