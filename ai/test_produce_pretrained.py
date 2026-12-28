import unittest
from unittest.mock import patch
from produce_pretrained import evaluate, TARGETS

class ProduceCheck(unittest.TestCase):
    @patch('produce_pretrained.checksum', return_value='mock')
    @patch('produce_pretrained.model')
    @patch('produce_pretrained.zipfile.ZipFile')
    @patch('produce_pretrained.hashlib.sha256')
    @patch('produce_pretrained.pixels')
    def test_matching(self, pixels, digest, archive, model, checksum):
        import json
        from produce_pretrained import ROOT
        rows = json.loads((ROOT / 'produce96.json').read_text())
        self.assertEqual(len(TARGETS), 10)
        archive.return_value.__enter__.return_value.read.return_value = b'jpeg'
        digest.return_value.hexdigest.side_effect = [
            row['sha256'] for row in rows if row['label'] in TARGETS]
        model.return_value.return_value = {'Củ cải'}
        results = evaluate('unused', 'unused')
        self.assertEqual(results['Củ cải'], [8, 8])
        self.assertEqual(results['Bầu'], [0, 8])
        self.assertEqual(pixels.call_count, 80)
