"""Rebuild the two optional Extended-A slices with fonttools 4.61.1 and brotli 1.2.1.
Run from tools/site after npm ci. Normal releases copy the reviewed, self-hosted files.
Keep the OFL, author and trademark information and the original extended fallbacks.
"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

for package, family, weight, alias in [
    ("@fontsource-variable", "ibm-plex-sans", "wght", "VH Body Extended A"),
    ("@fontsource", "eb-garamond", "400", "VH Display Extended A")
]:
    path=Path("node_modules",package,family,"files",f"{family}-latin-ext-{weight}-normal.woff2")
    font=TTFont(path, recalcTimestamp=False)
    choices=subset.Options()
    choices.layout_features=['*']
    choices.name_IDs=['*']
    choices.name_languages=['*']
    cutter=subset.Subsetter(options=choices)
    letters=set(range(0x100,0x180)) & set(font.getBestCmap())
    cutter.populate(unicodes=letters)
    cutter.subset(font)
    for record in list(font['name'].names):
        if record.nameID in (1,3,4,6,16,21,25):
            renamed=alias.replace(' ','') if record.nameID in (6,25) else alias
            font['name'].setName(renamed,record.nameID,record.platformID,record.platEncID,record.langID)
    output=Path("fonts",family+"-a.woff2")
    font.flavor="woff2"
    font.save(output)
    assert set(TTFont(output).getBestCmap())==letters
    assert set(map(ord,'ąćęłńśźżĄĆĘŁŃŚŹŻřČőű'))<=letters
    print(family,len(letters),output.stat().st_size)
