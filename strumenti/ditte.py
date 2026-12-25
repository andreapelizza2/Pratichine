"""Prepara gli elenchi della cartella ditte/ da Overture Maps (dati aperti), un file per regione.

    pip install pyarrow duckdb
    python strumenti/ditte.py 2026-12-16.0

Restano solo le ditte di impianti, gas ed edilizia: niente cellulari, email o studi professionali,
perché il repository è pubblico. Ogni riga: nome, indirizzo, cap, comune, telefono, sito, separati da tabulazioni.
"""
import os, re, sys, tempfile, unicodedata
import duckdb
import pyarrow as pa, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq

REGIONI = {
    '21': 'AL AT BI CN NO TO VB VC', '23': 'AO', '25': 'BG BS CO CR LC LO MB MI MN PV SO VA', '32': 'BZ TN',
    '34': 'BL PD RO TV VE VI VR', '36': 'GO PN TS UD', '42': 'GE IM SP SV', '45': 'BO FC FE MO PC PR RA RE RN',
    '52': 'AR FI GR LI LU MS PI PO PT SI', '55': 'PG TR', '57': 'AN AP FM MC PU', '62': 'FR LT RI RM VT',
    '65': 'AQ CH PE TE', '67': 'CB IS', '72': 'AV BN CE NA SA', '75': 'BA BR BT FG LE TA', '77': 'MT PZ',
    '78': 'CS CZ KR RC VV', '82': 'AG CL CT EN ME PA RG SR TP', '88': 'CA NU OG OR OT CI VS SS SU',
}
DOVE = {s: r for r, l in REGIONI.items() for s in l.split()} | {r: r for r in REGIONI}
MESTIERI = ('plumbing', 'hvac_service', 'hvac_supplier', 'electrician', 'contractor', 'building_contractor', 'fire_protection_service',
            'natural_gas_utility_provider', 'energy_company', 'b2b_energy_and_utility_service', 'b2b_oil_and_gas', 'solar_installation',
            'fireplace_service', 'hydraulic_equipment_supplier', 'mechanical_engineer', 'electrical_wholesaler', 'pipe_supplier')
PAROLE = r'idraulic|impiant|caldai|termotecn|bombol|\bgpl\b|\bgas\b|riscaldament|climatizz|condizionament|antincendi|estintor|bruciator|serbato'
MAI = ('architect', 'engineering_service', 'bar', 'restaurant', 'gas_station', 'fueling_station', 'gastropub', 'hotel', 'dentist', 'key_and_locksmith')


def scarica(versione, file):
    s = fs.S3FileSystem(anonymous=True, region='us-west-2')
    d = ds.dataset(f'overturemaps-us-west-2/release/{versione}/theme=places/type=place/', filesystem=s, format='parquet')
    lato = lambda k: pc.field('bbox', k)
    dentro = (lato('xmin') > 6.6) & (lato('xmin') < 18.6) & (lato('ymin') > 35.4) & (lato('ymin') < 47.1)
    w = None
    for b in d.to_batches(columns=['names', 'taxonomy', 'confidence', 'websites', 'phones', 'addresses', 'operating_status'], filter=dentro):
        if b.num_rows:
            w = w or pq.ParquetWriter(file, b.schema)
            w.write_table(pa.Table.from_batches([b]))
    w.close()


def pulito(t, n):
    return re.sub(r'\s+', ' ', t or '').strip()[:n]


def denominazione(t):
    t = re.sub(r'(\+39\s*)?\b3\d{2}[\s./-]?\d{3}[\s./-]?\d{3,4}\b|\S+@\S+', '', t or '')  # niente cellulari né email nel nome
    return pulito(t, 90).strip(' -|,;')


ITALIANO = {'Venice': 'Venezia', 'Milan': 'Milano', 'Rome': 'Roma', 'Turin': 'Torino', 'Florence': 'Firenze', 'Naples': 'Napoli', 'Genoa': 'Genova',
            'Padua': 'Padova', 'Mantua': 'Mantova', 'Leghorn': 'Livorno', 'Syracuse': 'Siracusa', 'Bozen': 'Bolzano', 'Trent': 'Trento', 'Monza And Brianza': 'Monza'}


def paese(t):
    t = pulito(t, 40)
    t = t.title() if t.isupper() else t
    return ITALIANO.get(t, t)


def norma(t):
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', t.lower()))


def fisso(t):
    """Solo numeri fissi e numeri verdi: i cellulari possono essere personali."""
    t = re.sub(r'[^\d+]', '', t or '')
    t = re.sub(r'^(\+39|0039)', '', t)
    return t if re.fullmatch(r'0\d{5,10}|80[03]\d{3,6}', t) else ''


def sito(t):
    t = re.sub(r'^https?://(www\.)?', '', pulito(t, 300)).split('?')[0].rstrip('/')
    return t if t and len(t) <= 60 and '.' in t and '@' not in t else ''


def main(versione):
    file = sys.argv[2] if len(sys.argv) > 2 else os.path.join(tempfile.mkdtemp(), 'italia.parquet')
    if not os.path.exists(file):
        scarica(versione, file)
    righe = duckdb.connect().execute(f"""
        select names.primary, addresses[1].freeform, addresses[1].postcode, addresses[1].locality, addresses[1].region, phones[1], websites[1]
        from '{file}'
        where addresses[1].country = 'IT' and confidence >= 0.4 and coalesce(operating_status, 'open') = 'open'
          and coalesce(taxonomy.primary, '') not in {MAI}
          and (taxonomy.primary in {MESTIERI} or regexp_matches(lower(names.primary), ?))
        order by confidence desc, names.primary, addresses[1].freeform""", [PAROLE]).fetchall()
    regione = lambda r: DOVE.get((r or '').removeprefix('IT-'))
    per_cap = {}
    for r in righe:
        if regione(r[4]) and r[2]:
            per_cap.setdefault(r[2], regione(r[4]))
    fatte, elenchi = {}, {r: [] for r in REGIONI}
    for nome, via, cap, comune, reg, tel, web in righe:
        nome, via, comune = denominazione(nome), pulito(via, 80), paese(comune)
        cap = cap if re.fullmatch(r'\d{5}', cap or '') else ''
        dove = regione(reg) or per_cap.get(cap)
        if len(nome) < 3 or not comune or not dove:
            continue
        k = (norma(nome), norma(comune))
        voce = [nome, via, cap, comune, fisso(tel), sito(web)]
        if k in fatte:  # doppione: si completa la voce già presa
            fatte[k][:] = [a or b for a, b in zip(fatte[k], voce)]
            continue
        fatte[k] = voce
        elenchi[dove].append(voce)
    cartella = os.path.join(os.path.dirname(__file__), '..', 'ditte')
    os.makedirs(cartella, exist_ok=True)
    for r, l in elenchi.items():
        l.sort(key=lambda v: (norma(v[0]), norma(v[3])))
        with open(os.path.join(cartella, r + '.txt'), 'w', encoding='utf-8', newline='\n') as f:
            f.write('\n'.join('\t'.join(v).rstrip('\t') for v in l) + '\n')
        print(r, len(l))


main(sys.argv[1])
