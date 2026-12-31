"""Run with python geography/tools/test_redraws.py. All fixtures are temporary."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from redraws import selected_images


class TestRedraws(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.folder = self.root / 'redraws'
        self.folder.mkdir()
        self.cards = [{'id': 'Q50', 'blocks': [
            {'text': 'overview'}, {'pair': [{'image': 'first.png'}, {'image': 'second.png'}]},
            {'states': [{'image': 'state.png'}]}]}]
        self.questions = [{'images': ['question.png']}, {'images': ['question.png']}]
        for ref in ('first.png', 'second.png', 'state.png', 'question.png'):
            (self.root / ref).write_bytes(ref.encode())

    def row(self, code, ref):
        name = code + '.png'
        data = name.encode()
        (self.folder / name).write_bytes(data)
        original = hashlib.sha256((self.root / ref).read_bytes()).hexdigest() if ref else None
        return dict(id=code, path=name, target=ref, originalHash=original,
                    replacementHash=hashlib.sha256(data).hexdigest())

    def apply(self, *rows):
        (self.folder / 'manifest.json').write_text(json.dumps(rows), encoding='utf8')
        return selected_images(self.root, self.cards, self.questions)

    def test_no_manifest(self):
        self.assertEqual(selected_images(self.root, self.cards, self.questions), {})

    def test_gallery_state_shared_question_and_new_overview(self):
        (self.root / 'old.png').write_bytes(b'first.png')
        mapping = self.apply(self.row('R01', 'old.png'), self.row('W01', 'state.png'),
                             self.row('R02', 'question.png'), self.row('N01', None))
        self.assertEqual(set(mapping), {'first.png', 'state.png', 'question.png', 'redraws/N01.png'})
        self.assertEqual(self.cards[0]['blocks'][0]['image'], 'redraws/N01.png')
        self.assertEqual((self.root / 'first.png').read_bytes(), b'first.png')
        self.assertEqual(mapping['first.png'].read_bytes(), b'R01.png')

    def test_shared_chapter_images(self):
        row = self.row('G10', 'question.png')
        (self.root / 'copy.png').write_bytes(b'question.png')
        row['alsoTargets'] = ['copy.png']
        with self.assertRaises(ValueError):
            self.apply(row)
        self.questions.append({'images': ['copy.png']})
        images = self.apply(row)
        self.assertEqual(images['question.png'], images['copy.png'])
        with self.assertRaises(ValueError):
            self.apply(row, self.row('G11', 'copy.png'))
        (self.root / 'copy.png').write_bytes(b'different')
        with self.assertRaises(ValueError):
            self.apply(row)

    def test_changed_files(self):
        row = self.row('W01', 'question.png')
        for field in ('replacementHash', 'originalHash'):
            with self.assertRaises(ValueError):
                self.apply({**row, field: '0' * 64})

    def test_adopted_replacement_needs_only_the_verified_new_file(self):
        row = dict(self.row('G28', 'first.png'), adopted=True)
        with self.assertRaises(ValueError):
            self.apply(row)
        self.cards[0]['blocks'][1]['pair'][0]['image'] = 'redraws/G28.png'
        (self.root / 'first.png').unlink()
        self.assertEqual(self.apply(row), {'redraws/G28.png': self.folder / 'G28.png'})
        for key, value in [('replacementHash', '1' * 64), ('originalHash', None),
                           ('alsoTargets', ['second.png'])]:
            with self.assertRaises(ValueError):
                self.apply({**row, key: value})
        self.cards[0]['blocks'][1]['pair'][0]['image'] = 'second.png'
        with self.assertRaises(ValueError):
            self.apply(row)

    def test_ambiguous_legacy_path_and_duplicates(self):
        (self.root / 'old.png').write_bytes(b'first.png')
        (self.root / 'second.png').write_bytes(b'first.png')
        row = self.row('R01', 'first.png')
        for rows in [(self.row('R02', 'old.png'),), (row, row), (row, self.row('W01', 'first.png'))]:
            with self.assertRaises(ValueError):
                self.apply(*rows)

    def test_outside_folder_and_missing_card(self):
        row = self.row('R01', 'first.png')
        with self.assertRaises(ValueError):
            self.apply({**row, 'path': '../first.png', 'replacementHash': row['originalHash']})
        self.cards.clear()
        with self.assertRaises(ValueError):
            self.apply(self.row('N01', None))


if __name__ == '__main__':
    unittest.main()
