import tempfile
import unittest
from pathlib import Path
from dataset import write, checksum
from precision_core import decide, select, export

class Core(unittest.TestCase):
    def test_boundary(self):
        self.assertEqual(decide(200,[34,6,51]),[])
        self.assertIn('train<200',decide(199,[34,6,51]))
        self.assertIn('recall<40%',decide(200,[34,6,52]))
        self.assertIn('precision<85%',decide(200,[33,7,0]))

    def test_small_samples(self):
        for data in (None,[0,0,0],[3,0,3],[1,0,91]):
            self.assertTrue(decide(999,data))

    def test_current(self):
        policy=select()
        self.assertEqual(len(policy['audit']),39)
        self.assertEqual(policy['names'],['Trứng','Cà chua','Cà rốt','Dưa chuột','Cà tím'])

    def test_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            src=Path(tmp)
            rows=[]
            for i,(split,classes) in enumerate([('train',[1,3]),('train',[1]),('val',[1]),('val',[3]),('test',[3])]):
                d=src/'images'/split
                d.mkdir(parents=True,exist_ok=True)
                photo=d/'tmp'
                photo.write_bytes(bytes([i]))
                uid=checksum(photo)
                photo.rename(d/(uid+'.jpg'))
                rows.append(dict(split=split,group=str(i),export_id=uid,boxes=[[c,0,0,1,1] for c in classes]))
            write(src/'manifest.json',rows)
            policy=dict(names=['A'],source_sha256=checksum(src/'manifest.json'),
                        audit=[dict(old_id=3,new_id=0,train=1)])
            target=src/'result'
            result=export(src,target,policy)
            self.assertEqual(result['images'],dict(train=1,val=2))
            self.assertEqual(result['val_background'],1)
            self.assertTrue(next((target/'labels/train').glob('*.txt')).read_text().startswith('0 '))
            self.assertFalse((target/'images/test').exists())
            with self.assertRaises(FileExistsError):
                export(src,target,policy)
            rows[2]['group']='0'
            write(src/'manifest.json',rows)
            policy['source_sha256']=checksum(src/'manifest.json')
            with self.assertRaises(ValueError):
                export(src,src/'bad',policy)
            self.assertFalse((src/'bad').exists())

class Balance(unittest.TestCase):
    def test_mixed_labels(self):
        from precision_balance import choose
        rows=[dict(export_id=str(i),group=str(i),boxes=[[n] for n in classes],split='train')
              for i,classes in enumerate([[0,1,1],[0],[1],[1],[1]])]
        rows.append(dict(export_id='v',split='val'))
        chosen,counts=choose(rows,['a','b'])
        self.assertEqual(counts,{'a':2,'b':2})
        self.assertNotIn('v',chosen)
        self.assertEqual(len(chosen),3)
        self.assertEqual(choose(rows[::-1],['a','b'])[0],chosen)
