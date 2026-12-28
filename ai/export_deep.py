"""Build the optional static asset from a verified local checkpoint."""
import sys
from pathlib import Path
from compare_scan import model, checksum

def export(source, destination):
    temp = destination.with_suffix('.partial.onnx')
    destination.parent.mkdir(parents=True, exist_ok=True)
    try:
        names = model(source,'fruit',export_path=temp)
        if [names[i] for i in (3,4,29,30)] != ['Bitter_Gourd','Bottle_Gourd','Potato','Radish']:
            raise ValueError('Unexpected labels')
        if checksum(temp) != '6807ab13b77359bcf988022a4dcc4f81a163dd95ba48126341724f8ca7ae47d7':
            raise ValueError('Unexpected export. Check tool versions before release.')
        temp.replace(destination)
    finally:
        temp.unlink(missing_ok=True)

if __name__ == '__main__':
    export(Path(sys.argv[1]),Path(sys.argv[2]))
