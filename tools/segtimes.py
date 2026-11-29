import json,sys
t=json.load(open(f'src/whatif/episodes/{sys.argv[1]}/timeline.json'))
a,b=int(sys.argv[2]),int(sys.argv[3]); frac=float(sys.argv[4]) if len(sys.argv)>4 else 0.5
print(','.join(str(round(s['start']+s['duration']*frac,2)) for s in t['segments'][a:b]))
