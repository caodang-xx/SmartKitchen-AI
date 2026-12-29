import unittest
from core20 import policy,balance
from dataset import read,ROOT

class Core20(unittest.TestCase):
    def test_policy(self):
        full=policy()
        strict=policy(True)
        self.assertEqual(len(full['names']),20)
        self.assertEqual(len(strict['names']),13)
        self.assertTrue(set(strict['names']) < set(full['names']))
        self.assertNotIn('Củ dền',strict['names'])
        self.assertNotIn('Tôm',strict['names'])
        for n in strict['names']:
            t,f,l=read(ROOT/'core20-val.json')['counts'][n]
            self.assertGreaterEqual(t+f,30)
            self.assertGreaterEqual(t/(t+f),.85)

    def test_split(self):
        rows=[dict(split='train',export_id=str(i),group=str(i),boxes=[[c] for c in classes])
              for i,classes in enumerate([[0,1],[0],[1],[1],[1]])]
        rows.append(dict(split='val',export_id='v',boxes=[[1]]))
        chosen=balance(rows,2,2)
        self.assertNotIn('v',chosen)
        self.assertIn('0',chosen)
        self.assertEqual(len(chosen),len(set(chosen)))

    def test_counts(self):
        for tag in ['core20','core13']:
            data=read(ROOT/(tag+'-summary.json'))
            self.assertEqual(data['images']['val'],1095)
            for n,c in data['per_class'].items():
                t,f,l=read(ROOT/'core20-val.json')['counts'][n]
                self.assertEqual(t+l,c['val'])
                self.assertTrue(219<=c['balanced']<=438)
