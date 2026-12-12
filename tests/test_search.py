"""Verify that global search results point at the right filtered view."""
import unittest
from urllib.parse import parse_qs, urlsplit

from generate import search_index


class SearchIndexTests(unittest.TestCase):
    def test_one_skill_per_profession_and_escaped_query(self):
        skill = "Щит + Атака & Защита?"
        profession = {"title": "Рыцарь", "sections": [{"entries": [{"name": skill}] * 2}]}
        documents = [("knight", {"profession": profession})]
        rows = search_index(documents, {}, {"collections": []}, None, None)
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0][2], "/professions/knight")
        self.assertEqual(parse_qs(urlsplit(rows[1][2]).query), {"q": [skill]})

    def test_items_include_category_rank_and_variant(self):
        gear = {"weapons": {"items": [
            {"name": "Меч", "category": "two-handed-swords", "id": 6000, "rank": "MA"},
        ]}}
        item = {"name": "Кольцо", "item_id": 321, "variant": "epic"}
        jewelry = {"ranks": [{"rank": "EL", "bosses": [{"items": [item]}]}]}
        rows = search_index([], gear, {"collections": []}, jewelry, None)
        self.assertEqual(rows[0][2:], ["/items/weapons/two-handed-swords?id=6000&rank=MA", "6000"])
        self.assertEqual(rows[1][2:], ["/items/pit-boss-jewelry?id=321&rank=EL&variant=epic", "321"])

    def test_same_name_markers_keep_distinct_destinations(self):
        markers = [{"name": "Шахта", "id": i} for i in ("mine_a", "mine_b")]
        world = {"layers": [{"title": "Места", "markers": markers}]}
        rows = search_index([], {}, {"collections": []}, None, world)
        self.assertEqual([parse_qs(urlsplit(row[2]).query)["marker"][0] for row in rows],
                         ["mine_a", "mine_b"])
