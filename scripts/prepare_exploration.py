"""Export the original workbook for the explorer and join university-name cities to GeoNames.

Usage: python scripts/prepare_exploration.py --raw /path/to/data_academic_performance.xlsx
       --cities /path/to/cities15000.zip --countries /path/to/ne-countries.geojson
No exam IDs, names, categories or source scores are rewritten. RECORD_ROW is an added row label.
"""
import argparse, csv, hashlib, json, unicodedata, zipfile
from pathlib import Path
import pandas as pd
ROOT = Path(__file__).resolve().parents[1]
def normalize(value):
    return ''.join(c for c in unicodedata.normalize('NFD', value.upper()) if not unicodedata.combining(c)).strip()
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--raw',type=Path,required=True)
    parser.add_argument('--cities',type=Path,required=True)
    parser.add_argument('--countries',type=Path,required=True)
    args=parser.parse_args()
    out=ROOT/'static/data';out.mkdir(exist_ok=True,parents=True)
    raw=pd.read_excel(args.raw,dtype=object)
    compact=pd.read_csv(out/'students.csv')
    assert len(raw)==len(compact)==12411
    assert (pd.to_numeric(raw.G_SC).to_numpy()==compact.pro.to_numpy()).all()
    assert (raw[['MAT_S11','CR_S11','CC_S11','BIO_S11','ENG_S11']].apply(pd.to_numeric).sum(axis=1).to_numpy()==compact.s11.to_numpy()).all()
    raw.insert(0,'RECORD_ROW',range(1,len(raw)+1))
    raw.to_csv(out/'source-records.csv',index=False)
    with zipfile.ZipFile(args.cities) as z:
        cities=[line.split('\t')for line in z.read('cities15000.txt').decode().splitlines() if line.split('\t')[8]=='CO']
    unis=list(csv.DictReader((out/'universities.csv').open()))
    places={}
    for uni in unis:
        label=uni['name'].rsplit('-',1)[-1].strip()
        key='BOGOTA' if label=='BOGOTÁ D.C.' else normalize(label)
        matches=[a for a in cities if key in {normalize(a[1]),normalize(a[2]),*[normalize(n)for n in a[3].split(',')]}]
        assert len(matches)==1,(label,len(matches))
        a=matches[0]
        places[label]={'key':label,'name':a[1],'latitude':float(a[4]),'longitude':float(a[5]),'geonameId':int(a[0]),'source':f'https://www.geonames.org/{a[0]}/'}
        uni.update({'id':int(uni['id']),'n':int(uni['n']),'city':label})
    country_data=json.loads(args.countries.read_text())
    country_codes={'COL','VEN','BRA','PER','ECU','PAN'}
    geo={'type':'FeatureCollection','features':[{'type':'Feature','properties':{'name':f['properties']['ADMIN'],'code':f['properties']['ADM0_A3']},'geometry':f['geometry']}for f in country_data['features'] if f['properties']['ADM0_A3'] in country_codes]}
    (out/'colombia-context.geojson').write_text(json.dumps(geo,separators=(',',':')))
    metadata={'universities':unis,'cities':list(places.values()),'sources':{'coordinates':'https://download.geonames.org/export/dump/cities15000.zip','coordinatesLicense':'GeoNames, CC BY 4.0','boundaries':'https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2','boundaryLicense':'Natural Earth, public domain'},'locationMeaning':'City named in each university label, matched to one Colombian GeoNames populated place. City coordinates are not campus coordinates.','sha256':{'cities15000':hashlib.sha256(args.cities.read_bytes()).hexdigest(),'countries':hashlib.sha256(args.countries.read_bytes()).hexdigest()},'sourceWorkbookColumns':raw.columns.tolist()[1:],'sourceRows':len(raw)}
    (out/'university-places.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2))
    print(f'Exported {len(raw)} original rows, {len(raw.columns)-1} original columns, {len(unis)} university-city joins, {len(places)} uniquely matched cities.')
if __name__=='__main__':main()
