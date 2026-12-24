// Sedi dei Vigili del fuoco per provincia, da FireOps (db/sedi, solo quelle convalidate, 23/12/2026): nome, latitudine, longitudine.
// Solo nomi e posizioni delle sedi. Dati di partenza © OpenStreetMap, licenza ODbL.
import { provinceDi } from './comuni.js';

const SEDI = {
  AG: `Sede centrale di Agrigento|37.29562|13.56668
Distaccamento aeroportuale di Lampedusa|35.50018|12.61740
Distaccamento di Canicattì|37.34362|13.85721
Distaccamento di Licata|37.10112|13.94433
Distaccamento di Santa Margherita di Belice|37.69671|13.01771
Distaccamento di Sciacca|37.52703|13.08070
Distaccamento volontario di Cianciana|37.51029|13.43247`,
  AL: `Sede centrale di Alessandria|44.90134|8.62772
Distaccamento di Acqui Terme|44.66747|8.47338
Distaccamento di Casale Monferrato|45.14064|8.45393
Distaccamento di Novi Ligure|44.75908|8.79174
Distaccamento di Ovada|44.63142|8.64442
Distaccamento di Tortona|44.90721|8.87081
Distaccamento volontario di Bosio|44.64928|8.79256
Distaccamento volontario di Valenza|45.02523|8.62370`,
  AN: `Sede centrale di Ancona|43.60864|13.51509
Direzione regionale Marche|43.60825|13.51531
Distaccamento aeroportuale di Ancona Falconara|43.61002|13.35878
Distaccamento di Arcevia|43.50606|12.94759
Distaccamento di Fabriano|43.34896|12.92516
Distaccamento di Jesi|43.51398|13.23829
Distaccamento di Osimo|43.48011|13.50134
Distaccamento di Senigallia|43.70096|13.20622
Distaccamento portuale di Ancona|43.62463|13.50094
Nucleo sommozzatori di Ancona|43.62468|13.50105`,
  AO: `Sede centrale di Aosta|45.74048|7.34735
Direzione regionale Valle d'Aosta|45.74046|7.34719
Distaccamento di Courmayeur|45.78992|6.97059
Distaccamento volontario di Ayas|45.82579|7.71485
Distaccamento volontario di Brusson|45.75673|7.73384
Distaccamento volontario di Challand-Saint-Anselme|45.71411|7.73682
Distaccamento volontario di Challand-Saint-Victor|45.68853|7.70443
Distaccamento volontario di Cogne|45.60927|7.35993
Distaccamento volontario di Degioz|45.59192|7.20871
Distaccamento volontario di Emarèse|45.72553|7.69928
Distaccamento volontario di Gignod|45.78214|7.29671
Distaccamento volontario di Introd|45.68881|7.18825
Distaccamento volontario di La Thuile|45.70888|6.95593
Distaccamento volontario di Lillianes|45.63360|7.84356
Distaccamento volontario di Pollein|45.72761|7.36018
Distaccamento volontario di Pont-Saint-Martin|45.59724|7.79832
Distaccamento volontario di Saint-Pierre|45.71151|7.22165
Distaccamento volontario di Sarre|45.72788|7.27319
Distaccamento volontario di Valtournanche|45.88276|7.62140
Distaccamento volontario di Villeneuve|45.70050|7.20540
Sede di Allein|45.81300|7.27248
Sede di Charvensod|45.72013|7.32012
Sede di Doues|45.81925|7.30665
Sede di Gressoney-Saint-Jean|45.76002|7.83601
Sede di Saint-Vincent|45.74956|7.64591
Sede di Étroubles|45.81906|7.23005`,
  AP: `Sede centrale di Ascoli Piceno|42.84515|13.62027
Distaccamento di San Benedetto del Tronto|42.95847|13.87554`,
  AQ: `Sede centrale di Avezzano|42.05443|13.43263
Sede centrale di L'Aquila|42.35348|13.40972
Direzione regionale Abruzzo|42.37161|13.34866
Distaccamento di Castel di Sangro|41.78201|14.10256
Distaccamento di Sulmona|42.04997|13.91993
Distaccamento volontario di Carsoli|42.09404|13.06462
Distaccamento volontario di Montereale|42.51948|13.24982
Distaccamento volontario di Ovindoli|42.13756|13.51715`,
  AR: `Sede centrale di Arezzo|43.45487|11.88434
Distaccamento di Bibbiena|43.70338|11.81286
Distaccamento di Cortona|43.28649|11.96274
Distaccamento di Montevarchi|43.53381|11.56028
Distaccamento volontario di Pratovecchio|43.78663|11.72300
Distaccamento volontario di Sansepolcro|43.56815|12.14804
Reparto volo di Arezzo|43.45890|11.84672`,
  AT: `Sede centrale di Asti|44.91237|8.20527
Distaccamento volontario di Canelli|44.71551|8.29286
Distaccamento volontario di Cocconato|45.08830|8.03894
Distaccamento volontario di Nizza Monferrato|44.77626|8.35481
Distaccamento volontario di Villanova d'Asti|44.94653|7.92987`,
  AV: `Sede centrale di Avellino|40.90709|14.78376
Distaccamento di Bisaccia|41.00593|15.36166
Distaccamento di Grottaminarda|41.06164|15.05641
Distaccamento di Lioni|40.87935|15.18906
Distaccamento di Montella|40.84052|15.02644
Distaccamento volontario di Ariano Irpino|41.14938|15.08956`,
  BA: `Sede centrale di Bari|41.09175|16.88913
Direzione regionale Puglia|41.11264|16.90275
Distaccamento aeroportuale di Bari|41.13497|16.75801
Distaccamento di Altamura|40.82755|16.53727
Distaccamento di Bari Carrassi|41.11488|16.86683
Distaccamento di Bari Fiera - Pizzimenti|41.13401|16.84087
Distaccamento di Corato|41.15877|16.41492
Distaccamento di Molfetta|41.20487|16.56705
Distaccamento di Monopoli|40.94604|17.30888
Distaccamento di Putignano|40.84659|17.12968
Distaccamento portuale di Bari|41.12997|16.86518`,
  BG: `Sede centrale di Bergamo|45.70257|9.68419
COR AIB Lombardia Curno|45.68985|9.61085
Distaccamento aeroportuale di Orio al Serio|45.66401|9.70883
Distaccamento di Clusone|45.87820|9.90795
Distaccamento di Dalmine|45.65470|9.62159
Distaccamento di Zogno|45.78916|9.64101
Distaccamento volontario di Credaro|45.65681|9.92973
Distaccamento volontario di Gazzaniga|45.79072|9.83036
Distaccamento volontario di Lovere|45.80684|10.06916
Distaccamento volontario di Madone|45.67181|9.49817
Distaccamento volontario di Romano di Lombardia|45.52813|9.76167
Distaccamento volontario di Treviglio|45.52085|9.60119
Polo didattico di Dalmine|45.65564|9.62191`,
  BI: `Sede centrale di Biella|45.55072|8.07660
Distaccamento volontario di Cossato|45.56145|8.17648
Distaccamento volontario di Valdilana|45.65279|8.18024`,
  BL: `Sede centrale di Belluno|46.12999|12.19510
Distaccamento di Agordo|46.28756|12.02230
Distaccamento di Cortina d'Ampezzo|46.53303|12.13908
Distaccamento di Feltre|46.02307|11.91397
Distaccamento di Pieve di Cadore|46.42593|12.36444
Distaccamento di Santo Stefano di Cadore|46.55739|12.54689
Distaccamento volontario di Agordo|46.28757|12.02251
Distaccamento volontario di Arabba|46.49836|11.89485
Distaccamento volontario di Auronzo di Cadore|46.55833|12.42420
Distaccamento volontario di Basso Feltrino|46.00922|11.93332
Distaccamento volontario di Belluno|46.13055|12.19489
Distaccamento volontario di Borca - Vodo|46.43722|12.22212
Distaccamento volontario di Calalzo di Cadore|46.44687|12.38954
Distaccamento volontario di Canale d'Agordo|46.35756|11.91435
Distaccamento volontario di Caprile|46.43713|11.99566
Distaccamento volontario di Colle Santa Lucia|46.44986|12.01483
Distaccamento volontario di Cortina d'Ampezzo|46.53341|12.13903
Distaccamento volontario di Costalissoio|46.57305|12.54482
Distaccamento volontario di Costalta|46.57858|12.57245
Distaccamento volontario di Dosoledo|46.59868|12.49340
Distaccamento volontario di Feltre|46.02311|11.91366
Distaccamento volontario di Gosaldo|46.22257|11.95854
Distaccamento volontario di Longarone|46.26403|12.30062
Distaccamento volontario di Lorenzago di Cadore|46.47995|12.46073
Distaccamento volontario di Lozzo di Cadore|46.48572|12.44497
Distaccamento volontario di Padola|46.60149|12.47986
Distaccamento volontario di Pieve d'Alpago|46.16021|12.36990
Distaccamento volontario di San Vito di Cadore|46.44818|12.21213
Distaccamento volontario di Selva di Cadore|46.44455|12.06021
Distaccamento volontario di Valle di Cadore (1)|46.41776|12.32707
Distaccamento volontario di Valle di Cadore (Vigili del Fuoco Peaio di Cadore)|46.41407|12.26239
Distaccamento volontario di Zoldo Alto|46.37540|12.12689`,
  BN: `Sede centrale di Benevento|41.13854|14.80201
Distaccamento di Bonea|41.05384|14.61176
Distaccamento di San Marco dei Cavoti|41.31398|14.87916
Distaccamento di Telese Terme|41.21545|14.50895
Distaccamento volontario di Vitulano|41.17421|14.64851`,
  BO: `Sede centrale di Bologna|44.53591|11.36686
Direzione regionale Emilia-Romagna|44.53722|11.36763
Distaccamento aeroportuale di Bologna|44.53142|11.28911
Distaccamento di Budrio|44.53793|11.54002
Distaccamento di Carlo Fava|44.48797|11.33425
Distaccamento di Dante Zini|44.48631|11.25860
Distaccamento di Imola|44.35690|11.71177
Distaccamento di Pianoro|44.41051|11.34757
Distaccamento di San Lazzaro di Savena|44.46929|11.42610
Distaccamento di Vergato|44.28937|11.11350
Distaccamento volontario di Bazzano|44.50899|11.08149
Distaccamento volontario di Castiglione dei Pepoli|44.14549|11.17119
Distaccamento volontario di Fontanelice|44.25272|11.54797
Distaccamento volontario di Gaggio Montano|44.18856|10.99805
Distaccamento volontario di Medicina|44.48040|11.63895
Distaccamento volontario di Molinella|44.60607|11.65719
Distaccamento volontario di Monghidoro|44.21653|11.32223
Distaccamento volontario di Monzuno|44.28905|11.27681
Distaccamento volontario di San Giovanni in Persiceto|44.63758|11.19133
Distaccamento volontario di San Pietro in Casale|44.69914|11.40166
Reparto volo di Bologna|44.53095|11.28912`,
  BR: `Sede centrale di Brindisi|40.64329|17.92426
Distaccamento aeroportuale di Brindisi|40.65933|17.94170
Distaccamento di Francavilla Fontana|40.53413|17.58062
Distaccamento di Ostuni|40.72276|17.58493
Distaccamento portuale di Brindisi|40.64182|17.95219
Nucleo sommozzatori di Brindisi|40.64169|17.95216
Sede stagionale di San Vito dei Normanni|40.65909|17.70739`,
  BS: `Sede centrale di Brescia|45.56112|10.21548
Distaccamento aeroportuale di Montichiari|45.42800|10.32423
Distaccamento di Darfo Boario Terme|45.89899|10.19414
Distaccamento di Gardone Val Trompia|45.68940|10.17651
Distaccamento di Salò|45.60746|10.51119
Distaccamento Nautico Lago di Garda|45.60724|10.53106
Distaccamento volontario di Bagolino|45.82300|10.46625
Distaccamento volontario di Breno|45.95962|10.30920
Distaccamento volontario di Chiari|45.52945|9.91093
Distaccamento volontario di Cunettone|45.58321|10.52435
Distaccamento volontario di Desenzano del Garda|45.44705|10.56491
Distaccamento volontario di Edolo|46.17912|10.33402
Distaccamento volontario di Lumezzane|45.64621|10.26067
Distaccamento volontario di Monte Isola|45.70525|10.09589
Distaccamento volontario di Orzinuovi|45.40495|9.92737
Distaccamento volontario di Paitone|45.55468|10.40582
Distaccamento volontario di Palazzolo sull'Oglio|45.58772|9.88008
Distaccamento volontario di Sale Marasino|45.71192|10.10989
Distaccamento volontario di Verolanuova|45.33195|10.08339
Distaccamento volontario di Vestone|45.70433|10.39229
Distaccamento volontario di Vezza d'Oglio|46.24104|10.40628`,
  BT: `Sede centrale di Barletta|41.30866|16.31089`,
  BZ: `Sede centrale di Bolzano|46.49474|11.31801
Distaccamento aeroportuale di Bolzano|46.46012|11.32324
Distaccamento di Anterselva di Sotto|46.83134|12.09077
Distaccamento volontario di Acereto|46.92550|11.97557
Distaccamento volontario di Aica|46.77884|11.64294
Distaccamento volontario di Aicha|46.49303|11.48492
Distaccamento volontario di Albes|46.67739|11.63107
Distaccamento volontario di Albions|46.62306|11.56109
Distaccamento volontario di Aldino|46.36860|11.35319
Distaccamento volontario di Alliz|46.63363|10.71785
Distaccamento volontario di Alpe di Siusi|46.54029|11.62007
Distaccamento volontario di Altenburg|46.37277|11.23862
Distaccamento volontario di Andriano|46.52040|11.23302
Distaccamento volontario di Anterivo|46.27774|11.36552
Distaccamento volontario di Antermoia|46.69122|11.85026
Distaccamento volontario di Anterselva di Mezzo|46.86283|12.10741
Distaccamento volontario di Astfeld|46.66738|11.36586
Distaccamento volontario di Auna di Sopra|46.56036|11.41105
Distaccamento volontario di Auna di Sotto|46.51275|11.44158
Distaccamento volontario di Avelengo|46.64612|11.22452
Distaccamento volontario di Avigna|46.56466|11.35244
Distaccamento volontario di Badia|46.60990|11.89887
Distaccamento volontario di Barbiano|46.60484|11.52129
Distaccamento volontario di Bolzano Città|46.49428|11.35601
Distaccamento volontario di Bolzano Gries|46.49548|11.31703
Distaccamento volontario di Bolzano Gruppo Colle|46.47893|11.37031
Distaccamento volontario di Bolzano Oltrisarco|46.48647|11.34613
Distaccamento volontario di Braies|46.71835|12.12847
Distaccamento volontario di Bressanone|46.71722|11.65227
Distaccamento volontario di Bronzolo|46.40525|11.32034
Distaccamento volontario di Brunico|46.79776|11.94580
Distaccamento volontario di Buchholz|46.24654|11.24088
Distaccamento volontario di Burgusio|46.71134|10.53159
Distaccamento volontario di Caerna|46.66618|11.57782
Distaccamento volontario di Caines|46.69831|11.17226
Distaccamento volontario di Caldaro Paese|46.41361|11.24442
Distaccamento volontario di Caminata di Tures|46.90165|11.95662
Distaccamento volontario di Caminata di Vizze|46.95883|11.54565
Distaccamento volontario di Campill - Longiarù|46.64102|11.86284
Distaccamento volontario di Campo di Trens|46.86480|11.47772
Distaccamento volontario di Campo Tures (Alte Feuerwehrhalle)|46.92038|11.95442
Distaccamento volontario di Campo Tures (Freiwillige Feuerwehr Rein in Taufers)|46.95031|12.06820
Distaccamento volontario di Campodazzo|46.53312|11.48887
Distaccamento volontario di Cardano-Cornedo all'Isarco|46.49224|11.39431
Distaccamento volontario di Carezza|46.40573|11.58621
Distaccamento volontario di Castelbello|46.62819|10.90420
Distaccamento volontario di Casteldarne|46.79672|11.83509
Distaccamento volontario di Castelrotto|46.56623|11.55726
Distaccamento volontario di Cauria|46.27188|11.28383
Distaccamento volontario di Cengles|46.61242|10.63764
Distaccamento volontario di Cermes|46.63396|11.14450
Distaccamento volontario di Chienes|46.81003|11.84135
Distaccamento volontario di Chiusa|46.64169|11.57208
Distaccamento volontario di Ciardes|46.63727|10.93748
Distaccamento volontario di Cirlano|46.64368|10.98776
Distaccamento volontario di Clusio|46.69251|10.52490
Distaccamento volontario di Coldrano|46.62067|10.82592
Distaccamento volontario di Colfosco|46.55440|11.85620
Distaccamento volontario di Collalbo|46.53870|11.45726
Distaccamento volontario di Colle Isarco|46.93982|11.44000
Distaccamento volontario di Collepietra|46.48491|11.45953
Distaccamento volontario di Cologna di Sopra|46.52258|11.29823
Distaccamento volontario di Colsano|46.63098|10.91446
Distaccamento volontario di Comagoi|46.57592|10.54029
Distaccamento volontario di Corona|46.32492|11.21608
Distaccamento volontario di Cortaccia sulla Strada del Vino|46.31367|11.22168
Distaccamento volontario di Cortina sulla Strada del Vino|46.26841|11.22419
Distaccamento volontario di Corvara in Badia|46.54975|11.87372
Distaccamento volontario di Corvara in Passiria|46.87060|11.15049
Distaccamento volontario di Corzes|46.62946|10.75593
Distaccamento volontario di Covelano|46.62087|10.76461
Distaccamento volontario di Curon Venosta|46.80663|10.54234
Distaccamento volontario di Dobbiaco|46.73498|12.22118
Distaccamento volontario di Dosso|46.84575|11.48501
Distaccamento volontario di Ega|46.40514|11.50661
Distaccamento volontario di Egna|46.32239|11.27609
Distaccamento volontario di Elvas|46.73347|11.66711
Distaccamento volontario di Eores|46.66689|11.68856
Distaccamento volontario di Eppan/Berg|46.46890|11.24760
Distaccamento volontario di Falzes|46.81197|11.88247
Distaccamento volontario di Favagna di Sotto|46.27263|11.18226
Distaccamento volontario di Fiumes|46.76480|11.68413
Distaccamento volontario di Fiè allo Sciliar|46.51868|11.50311
Distaccamento volontario di Fleres|46.95643|11.37801
Distaccamento volontario di Foiana|46.58933|11.14696
Distaccamento volontario di Fortezza|46.78623|11.61326
Distaccamento volontario di Frangarto|46.47795|11.29815
Distaccamento volontario di Frassineto|46.56371|11.26384
Distaccamento volontario di Gais|46.83694|11.94842
Distaccamento volontario di Gargazzone|46.57930|11.20003
Distaccamento volontario di Gasteig|46.88029|11.40373
Distaccamento volontario di Girlan|46.46188|11.27990
Distaccamento volontario di Glorenza|46.66916|10.55332
Distaccamento volontario di Gratsch|46.68869|11.14136
Distaccamento volontario di Grissiano|46.53851|11.18130
Distaccamento volontario di Gudon|46.64834|11.59787
Distaccamento volontario di Infoburo Pfelders|46.79550|11.09088
Distaccamento volontario di Issengo|46.81480|11.86280
Distaccamento volontario di Jaufental|46.85551|11.38723
Distaccamento volontario di La Valle|46.65862|11.92393
Distaccamento volontario di La Villa|46.58274|11.89785
Distaccamento volontario di Labers|46.66839|11.20065
Distaccamento volontario di Laces (FF Tarsch - Vigili del Fuoco volontari Tarres)|46.60771|10.87948
Distaccamento volontario di Laces (Freiwillige Feuerwehr Latsch - Vigili del Fuoco volontari Laces)|46.61447|10.85790
Distaccamento volontario di Laghetti|46.27318|11.24141
Distaccamento volontario di Lagundo|46.67889|11.13087
Distaccamento volontario di Laion|46.60803|11.56669
Distaccamento volontario di Laives (Freiwillige Feuerwehr Leifers - Vigili del Fuoco volontari Laives)|46.42811|11.33315
Distaccamento volontario di Laives (Freiwillige Feuerwehr St. Jakob/Grutzen)|46.45894|11.33290
Distaccamento volontario di Lana|46.61236|11.15527
Distaccamento volontario di Lana di Sotto|46.60004|11.16349
Distaccamento volontario di lappago|46.91918|11.80324
Distaccamento volontario di Lasa|46.61909|10.69457
Distaccamento volontario di Laudes|46.67938|10.53514
Distaccamento volontario di Lauregno|46.45414|11.06223
Distaccamento volontario di Lazfons|46.67039|11.54801
Distaccamento volontario di Longostagno|46.55427|11.49186
Distaccamento volontario di Luson|46.74625|11.76221
Distaccamento volontario di Lutago|46.95412|11.92139
Distaccamento volontario di Magrè sulla Strada del Vino|46.28272|11.20929
Distaccamento volontario di Malles|46.68670|10.54402
Distaccamento volontario di Mantana|46.77188|11.85884
Distaccamento volontario di Maranza|46.81459|11.66383
Distaccamento volontario di Mareta|46.89217|11.35265
Distaccamento volontario di Marlengo|46.65576|11.14013
Distaccamento volontario di Martello|46.55586|10.78016
Distaccamento volontario di Mazia|46.69501|10.61781
Distaccamento volontario di Meltina|46.58693|11.25324
Distaccamento volontario di Merano Maia Alta|46.67010|11.17396
Distaccamento volontario di Merano Wolkenstein|46.66742|11.15619
Distaccamento volontario di Mezzaselva|46.80680|11.57403
Distaccamento volontario di Millan|46.70663|11.66309
Distaccamento volontario di Missian|46.48492|11.25370
Distaccamento volontario di Mitterdorf|46.41421|11.23460
Distaccamento volontario di Molini di Tures|46.89942|11.94228
Distaccamento volontario di Monguelfo|46.75863|12.10165
Distaccamento volontario di Montagna sulla Strada del Vino|46.33089|11.30298
Distaccamento volontario di Monte San Pietro|46.39726|11.39441
Distaccamento volontario di Monte San Zeno|46.67435|11.16954
Distaccamento volontario di Montechiaro|46.63690|10.56820
Distaccamento volontario di Montefranco|46.64070|11.18754
Distaccamento volontario di Montefranco Sinigo|46.63908|11.17533
Distaccamento volontario di Monticolo|46.41759|11.27683
Distaccamento volontario di Morter|46.60535|10.82090
Distaccamento volontario di Moso|46.68873|12.36376
Distaccamento volontario di Moso in Passiria|46.83091|11.16825
Distaccamento volontario di Mules|46.85394|11.52225
Distaccamento volontario di Nalles|46.54373|11.20627
Distaccamento volontario di Narano|46.57668|11.16051
Distaccamento volontario di Naturno|46.64870|11.00754
Distaccamento volontario di Naz|46.75219|11.68086
Distaccamento volontario di Nova Levante|46.42762|11.53947
Distaccamento volontario di Nova Ponente|46.41461|11.42582
Distaccamento volontario di Novacella|46.74093|11.65184
Distaccamento volontario di Novale Basso|46.85509|11.50307
Distaccamento volontario di Olmi|46.34684|11.35262
Distaccamento volontario di Ora|46.34836|11.30199
Distaccamento volontario di Ortisei|46.57508|11.66735
Distaccamento volontario di Paese|46.68744|11.12839
Distaccamento volontario di Parcines (Freiwillige Feuerwehr Partschins - Vigili del Fuoco volontari di Parcines)|46.68455|11.07990
Distaccamento volontario di Parcines (Freiwillige Feuerwehr Töll - Vigili del Fuoco volontari Tel)|46.67364|11.07915
Distaccamento volontario di Pavicolo|46.62403|11.10555
Distaccamento volontario di Pedrossi|46.81348|10.57878
Distaccamento volontario di Pennes|46.78060|11.41345
Distaccamento volontario di Penone|46.30309|11.20019
Distaccamento volontario di Perca|46.79212|11.98109
Distaccamento volontario di Pfunders|46.89256|11.70455
Distaccamento volontario di Pianizza di Sopra|46.43806|11.24937
Distaccamento volontario di Piavenna|46.74305|10.56291
Distaccamento volontario di Pieve di Marebbe|46.71895|11.91820
Distaccamento volontario di Planca di Sotto|46.77163|12.19275
Distaccamento volontario di Planol|46.72231|10.57882
Distaccamento volontario di Plars di Sopra|46.68769|11.10180
Distaccamento volontario di Plata|46.82152|11.17649
Distaccamento volontario di Plaus|46.65586|11.03899
Distaccamento volontario di Plazzoles|46.55574|11.12048
Distaccamento volontario di Ponte Gardena Pruce|46.59718|11.52980
Distaccamento volontario di Postal|46.60764|11.19466
Distaccamento volontario di Prati|46.89941|11.46288
Distaccamento volontario di Prato alla Drava|46.74032|12.35983
Distaccamento volontario di Prato allo Stelvio|46.61917|10.58892
Distaccamento volontario di Predoi|47.03793|12.10268
Distaccamento volontario di Predonico|46.49871|11.22926
Distaccamento volontario di Prissiano|46.55281|11.17914
Distaccamento volontario di Proves|46.47795|11.02233
Distaccamento volontario di Pruno|46.87583|11.44520
Distaccamento volontario di Rablà|46.67092|11.06011
Distaccamento volontario di Racines|46.88298|11.37855
Distaccamento volontario di Racines di Dentro|46.86439|11.31718
Distaccamento volontario di Rasa|46.74928|11.66117
Distaccamento volontario di Rasun di Sopra|46.79102|12.05832
Distaccamento volontario di Rasun di Sotto|46.78154|12.04842
Distaccamento volontario di Redagno di Sopra|46.34694|11.39659
Distaccamento volontario di Reinswald|46.68852|11.41736
Distaccamento volontario di Resia|46.82929|10.51824
Distaccamento volontario di Ridnaun|46.91660|11.29072
Distaccamento volontario di Rifair|46.65003|10.47949
Distaccamento volontario di Rifiano|46.70509|11.18509
Distaccamento volontario di Rio di Pusteria|46.79779|11.66739
Distaccamento volontario di Rio Molino|46.84830|11.98528
Distaccamento volontario di Riobianco|46.94919|11.87666
Distaccamento volontario di Riolagundo|46.64325|11.07185
Distaccamento volontario di Riscone|46.77710|11.95244
Distaccamento volontario di Riva di Sotto|46.49520|11.25616
Distaccamento volontario di Rodengo|46.77873|11.69053
Distaccamento volontario di Ronchi|46.32872|11.23573
Distaccamento volontario di Salorno sulla Strada del Vino|46.23816|11.20930
Distaccamento volontario di Saltusio|46.72989|11.20026
Distaccamento volontario di San Candido|46.73470|12.28786
Distaccamento volontario di San Cassiano|46.56981|11.93485
Distaccamento volontario di San Felice|46.49327|11.12986
Distaccamento volontario di San Genesio Atesino|46.53491|11.32914
Distaccamento volontario di San Giacomo|46.96772|11.60192
Distaccamento volontario di San Giorgio|46.81800|11.93023
Distaccamento volontario di San Giovanni di Valle Aurina|46.98133|11.94221
Distaccamento volontario di San Giuseppe al Lago|46.38157|11.24845
Distaccamento volontario di San Leonardo in Passiria|46.81228|11.24452
Distaccamento volontario di San Lorenzo di Sebato|46.78189|11.90618
Distaccamento volontario di San Lugano|46.31200|11.39235
Distaccamento volontario di San Martino in Badia|46.68280|11.89841
Distaccamento volontario di San Martino in Casies|46.81092|12.22723
Distaccamento volontario di San Martino in Passiria|46.78250|11.22675
Distaccamento volontario di San Michele|46.57891|11.59916
Distaccamento volontario di San Nicolò - Caldaro|46.42006|11.23291
Distaccamento volontario di San Nicolò - Ultimo|46.51181|10.92404
Distaccamento volontario di San Pancrazio|46.58687|11.08657
Distaccamento volontario di San Pietro (Freiwillige Feuerwehr St. Peter - Vigili del Fuoco volontari S. Pietro)|46.64000|11.68056
Distaccamento volontario di San Pietro (Freiwillige Feuerwehr St. Peter)|46.60278|11.61161
Distaccamento volontario di San Pietro Mezzomonte|46.66939|11.61137
Distaccamento volontario di San Sigismondo|46.81286|11.80375
Distaccamento volontario di San Silvestro|46.74460|12.23465
Distaccamento volontario di San Valentino alla Muta|46.76575|10.53485
Distaccamento volontario di San Valentino di Sopra|46.44747|11.47777
Distaccamento volontario di San Vigilio|46.65714|11.16821
Distaccamento volontario di San Vigilio di Marebbe|46.70054|11.93160
Distaccamento volontario di Sand in Taufers|46.91529|11.96239
Distaccamento volontario di Sant'Andrea in Monte|46.69998|11.67804
Distaccamento volontario di Sant'Antonio|46.40940|11.23361
Distaccamento volontario di Sant'Osvaldo|46.55766|11.52167
Distaccamento volontario di Santa Caterina|46.68968|10.93398
Distaccamento volontario di Santa Cristina Valgardena|46.55826|11.72054
Distaccamento volontario di Santa Gertrude|46.49137|10.87968
Distaccamento volontario di Santa Maddalena (Freiwillige Feuerwehr St. Magdalena - VVF Santa Maddalena)|46.83598|12.23849
Distaccamento volontario di Santa Maddalena (Freiwillige Feuerwehr St. Magdalena Villnöß)|46.64100|11.71547
Distaccamento volontario di Santa Maria|46.74386|12.20307
Distaccamento volontario di Santa Valburga|46.54806|11.00628
Distaccamento volontario di Santo Stefano|46.77001|11.92338
Distaccamento volontario di Sarentino (FF Sarnthein)|46.63492|11.35880
Distaccamento volontario di Sarentino (Freiwillige Feuerwehr Sarnthein)|46.64175|11.35638
Distaccamento volontario di Sarnes|46.68634|11.64798
Distaccamento volontario di Scaleres|46.73997|11.59586
Distaccamento volontario di Scena|46.68803|11.18946
Distaccamento volontario di Scezze|46.69251|11.63236
Distaccamento volontario di Sciaves|46.77227|11.66527
Distaccamento volontario di Selva dei Molini|46.89023|11.86238
Distaccamento volontario di Selva di Val Gardena|46.55501|11.75669
Distaccamento volontario di Senale|46.51011|11.11031
Distaccamento volontario di Senales (FF Karthaus - VVF Certosa)|46.70392|10.91002
Distaccamento volontario di Senales (FF Unsere Frau in Schnals)|46.72184|10.86079
Distaccamento volontario di Sesto|46.69768|12.35586
Distaccamento volontario di Settequerce|46.50951|11.27426
Distaccamento volontario di Silandro|46.62622|10.77713
Distaccamento volontario di Siusi allo Sciliar|46.54383|11.56465
Distaccamento volontario di Slingia|46.70519|10.47413
Distaccamento volontario di Sluderno|46.66351|10.58246
Distaccamento volontario di Snodres|46.67682|11.59852
Distaccamento volontario di Solda|46.51500|10.59813
Distaccamento volontario di Soli|46.36269|11.23873
Distaccamento volontario di Soprabolzano|46.53064|11.41168
Distaccamento volontario di Sorafurcia|46.74577|12.00339
Distaccamento volontario di Spelonca|46.75533|11.61460
Distaccamento volontario di Spinga|46.78872|11.65184
Distaccamento volontario di St Michael|46.45619|11.25681
Distaccamento volontario di St Pauls|46.47071|11.26416
Distaccamento volontario di Stava|46.64507|10.96582
Distaccamento volontario di Stegona|46.79605|11.92562
Distaccamento volontario di Stelvio|46.59736|10.54301
Distaccamento volontario di Stulles|46.82789|11.19806
Distaccamento volontario di Tablà|46.63452|10.97511
Distaccamento volontario di Tagusa|46.59165|11.55355
Distaccamento volontario di Talle|46.73444|11.22783
Distaccamento volontario di Tanas|46.63934|10.66853
Distaccamento volontario di Tarces|46.68118|10.56345
Distaccamento volontario di Telves|46.89270|11.38744
Distaccamento volontario di Teodone|46.80335|11.95274
Distaccamento volontario di Terento|46.82989|11.77543
Distaccamento volontario di Terlano|46.52799|11.24958
Distaccamento volontario di Termeno sulla Strada del Vino|46.34080|11.24428
Distaccamento volontario di Tesido|46.76434|12.11319
Distaccamento volontario di Tesimo|46.56244|11.17074
Distaccamento volontario di Thal|46.56448|10.78285
Distaccamento volontario di Tires|46.46629|11.53037
Distaccamento volontario di Tirolo|46.69177|11.15539
Distaccamento volontario di Tiso|46.65174|11.62299
Distaccamento volontario di Trens|46.87427|11.48690
Distaccamento volontario di Trodena nel Parco Naturale|46.32348|11.35112
Distaccamento volontario di Tubre|46.64568|10.46333
Distaccamento volontario di Tunes|46.89068|11.41713
Distaccamento volontario di Ultimo/Alsago|46.72316|10.55788
Distaccamento volontario di Ums|46.50406|11.51800
Distaccamento volontario di Unterplanitzing|46.42796|11.25373
Distaccamento volontario di Vadena|46.41163|11.30335
Distaccamento volontario di Valas|46.58534|11.29546
Distaccamento volontario di Valdaora|46.75878|12.02976
Distaccamento volontario di Valdaora di Sopra|46.75633|12.03972
Distaccamento volontario di Valdaora di Sotto|46.76678|12.01911
Distaccamento volontario di Vallarga|46.84406|11.72678
Distaccamento volontario di Valle Aurina|46.99458|11.97962
Distaccamento volontario di Valles|46.84215|11.62853
Distaccamento volontario di Valtina|46.82609|11.28827
Distaccamento volontario di Vandoies di Sopra|46.81232|11.75576
Distaccamento volontario di Vandoies di Sotto|46.81571|11.71646
Distaccamento volontario di Vanga|46.56036|11.38247
Distaccamento volontario di Varna|46.73906|11.63839
Distaccamento volontario di Velloi|46.69548|11.11311
Distaccamento volontario di Velturno|46.66817|11.59830
Distaccamento volontario di Verano|46.60598|11.22717
Distaccamento volontario di Verdignes|46.65527|11.57219
Distaccamento volontario di Verdins|46.71228|11.20532
Distaccamento volontario di Versciaco di Sopra|46.73185|12.32686
Distaccamento volontario di Vezzano (Freiwillige Feuerwehr - Vigili del Fuoco Volontari)|46.62411|10.81317
Distaccamento volontario di Vila di Sopra|46.81558|12.00127
Distaccamento volontario di Villa Ottone|46.86255|11.94685
Distaccamento volontario di Villa Santa Caterina|46.81427|11.94561
Distaccamento volontario di Villabassa|46.73887|12.17047
Distaccamento volontario di Villandro|46.63119|11.53995
Distaccamento volontario di Vilpiano|46.55800|11.22321
Distaccamento volontario di Vipiteno|46.89101|11.43588
Distaccamento volontario di Welschellen - Rina|46.71572|11.87808
Polo didattico di Vilpiano|46.56124|11.22668
Sede di Roncadizza|46.57350|11.64677
Sede di Tiles|46.70979|11.63102
Sede di Vernuer|46.72622|11.18156`,
  CA: `Sede centrale di Cagliari|39.24364|9.15080
Direzione regionale Sardegna (1)|39.24317|9.15099
Distaccamento aeroportuale di Cagliari Elmas|39.25500|9.05655
Distaccamento di Cagliari|39.21137|9.11358
Distaccamento di Carbonia|39.16452|8.51882
Distaccamento di Cittadino Cagliari|39.21152|9.11370
Distaccamento di Iglesias|39.30037|8.56430
Distaccamento di Mandas|39.65216|9.13303
Distaccamento di San Vito|39.43256|9.54977
Distaccamento di Sanluri|39.55391|8.90866
Distaccamento volontario di Carloforte|39.14785|8.30534
Nucleo sommozzatori di Cagliari|39.21122|9.11347`,
  CB: `Sede centrale di Campobasso|41.56595|14.66495
Direzione regionale Molise|41.56622|14.66502
Distaccamento di Santa Croce di Magliano|41.71113|14.98862
Distaccamento di Termoli|41.94661|14.99916`,
  CE: `Sede centrale di Caserta|41.07972|14.35712
Distaccamento di Aversa|40.98806|14.20371
Distaccamento di Marcianise|41.03278|14.31558
Distaccamento di Mondragone|41.10611|13.90013
Distaccamento di Piedimonte Matese|41.35100|14.36954
Distaccamento di Teano|41.24461|14.07145
Presidio Acquatico di Cellole|41.18391|13.81465
Presidio Acquatico di Mondragone|41.11242|13.87704`,
  CH: `Sede centrale di Chieti|42.36120|14.19345
Distaccamento di Casoli|42.12485|14.27951
Distaccamento di Lanciano|42.23539|14.39826
Distaccamento di Ortona|42.34798|14.38524
Distaccamento di Vasto|42.11396|14.70226
Distaccamento volontario di Gissi|42.02012|14.53954`,
  CL: `Sede centrale di Caltanissetta|37.49253|14.04327
Distaccamento di Gela|37.08061|14.24217
Distaccamento di Mazzarino|37.30110|14.20883
Distaccamento di Mussomeli|37.58292|13.74737
Distaccamento volontario di Niscemi|37.13589|14.39855`,
  CN: `Sede centrale di Cuneo|44.37340|7.52448
Distaccamento aeroportuale di Levaldigi|44.54595|7.61672
Distaccamento di Alba|44.69976|8.04067
Distaccamento di Fossano|44.55403|7.72374
Distaccamento di Mondovì|44.40732|7.81078
Distaccamento di Saluzzo|44.63866|7.50431
Distaccamento volontario di Barge|44.73123|7.32069
Distaccamento volontario di Bra|44.69623|7.84612
Distaccamento volontario di Busca|44.51878|7.47846
Distaccamento volontario di Ceva|44.38065|8.02323
Distaccamento volontario di Cortemilia|44.58089|8.19196
Distaccamento volontario di Dogliani|44.53074|7.95014
Distaccamento volontario di Dronero|44.46740|7.34646
Distaccamento volontario di Garessio|44.20658|8.01081
Distaccamento volontario di Morozzo|44.42437|7.71235
Distaccamento volontario di Ormea|44.14869|7.91481
Distaccamento volontario di Racconigi|44.76720|7.67605
Distaccamento volontario di Santo Stefano Belbo|44.71100|8.23889
Distaccamento volontario di Savigliano|44.64426|7.65907
Distaccamento volontario di Sommariva Bosco|44.77141|7.78600
Distaccamento volontario di Venasca|44.56087|7.39451`,
  CO: `Sede centrale di Cantù|45.74762|9.13280
Sede centrale di Como|45.80087|9.09606
Sede centrale di Menaggio|46.02012|9.22095
Distaccamento volontario di Appiano Gentile|45.73314|8.98295
Distaccamento volontario di Cantù|45.74768|9.13284
Distaccamento volontario di Canzo|45.84579|9.25607
Distaccamento volontario di Centro Valle Intelvi|45.96661|9.07686
Distaccamento volontario di Dongo|46.13495|9.28768
Distaccamento volontario di Erba|45.80374|9.22853
Distaccamento volontario di Lomazzo|45.69751|9.04254`,
  CR: `Sede centrale di Cremona|45.15117|10.02517
Distaccamento di Crema|45.35360|9.68955
Distaccamento volontario di Piadena - Drizzona|45.13425|10.34795`,
  CS: `Sede centrale di Cosenza|39.30094|16.24802
Distaccamento di Castrovillari|39.81618|16.20596
Distaccamento di Corigliano-Rossano|39.60323|16.63315
Distaccamento di Paola|39.36316|16.03983
Distaccamento di Rende|39.34777|16.23661
Distaccamento di San Giovanni in Fiore|39.26625|16.68209
Distaccamento di Scalea|39.80045|15.79521
Distaccamento volontario di Acri|39.50064|16.40508
Distaccamento volontario di Trebisacce|39.88141|16.54606
Presidio rurale di Acri|39.50071|16.40514`,
  CT: `Sede centrale di Catania|37.51562|15.07575
Distaccamento aeroportuale di Catania|37.47015|15.06101
Distaccamento Cittadino Catania Nord|37.54325|15.04730
Distaccamento Cittadino Sud|37.44982|15.04843
Distaccamento di Acireale|37.61984|15.15142
Distaccamento di Adrano|37.66342|14.83449
Distaccamento di Caltagirone|37.23036|14.52936
Distaccamento di Palagonia|37.33579|14.72468
Distaccamento di Paternò|37.56965|14.91788
Distaccamento di Randazzo|37.87737|14.96436
Distaccamento di Riposto|37.72474|15.21080
Distaccamento portuale di Catania|37.49832|15.09424
Distaccamento volontario di Linguaglossa|37.83976|15.14180
Distaccamento volontario di Maletto|37.82916|14.86173
Distaccamento volontario di Vizzini|37.17296|14.76559
Nucleo sommozzatori di Catania|37.48200|15.07509
Reparto volo di Catania|37.47045|15.06045`,
  CZ: `Sede centrale di Catanzaro|38.91757|16.58459
Direzione regionale Calabria|38.90688|16.57177
Distaccamento aeroportuale di Lamezia Terme|38.90991|16.24226
Distaccamento di Chiaravalle Centrale|38.68156|16.40334
Distaccamento di Lamezia Terme|38.95978|16.25505
Distaccamento di Sellia Marina|38.90131|16.75455
Distaccamento di Soverato|38.70090|16.52487
Distaccamento volontario di Girifalco|38.82221|16.42577
Distaccamento volontario di Martirano Lombardo|39.07324|16.23426
Distaccamento volontario di Taverna|39.02124|16.58329
Polo didattico di Lamezia Terme|38.96033|16.25517
Reparto volo di Lamezia Terme|38.90868|16.25224`,
  EN: `Sede centrale di Enna|37.54882|14.30259
Distaccamento di Leonforte|37.64116|14.39922
Distaccamento di Nicosia|37.75567|14.40260
Distaccamento di Piazza Armerina|37.41231|14.38698
Distaccamento volontario di Troina|37.78780|14.60185
Sede stagionale di Catenanuova|37.57403|14.69292
Sede stagionale di Pietraperzia|37.42180|14.13898`,
  FC: `Sede centrale di Forlì|44.21371|12.06172
Distaccamento aeroportuale di Forlì|44.19570|12.07593
Distaccamento di Bagno di Romagna|43.84832|11.97707
Distaccamento di Bagno di Romagna|43.84834|11.97688
Distaccamento di Cesena|44.15587|12.24054
Distaccamento di Cesenatico|44.19455|12.39970
Distaccamento di Rocca San Casciano|44.04982|11.82994
Distaccamento di Savignano sul Rubicone|44.08337|12.41559
Distaccamento volontario di Cesenatico|44.19452|12.39990
Distaccamento volontario di Civitella di Romagna|44.00682|11.93841
Distaccamento volontario di Modigliana|44.17089|11.81478
Distaccamento volontario di Savignano sul Rubicone|44.08343|12.41558
Presidio Acquatico di Cesenatico|44.20513|12.39922
Presidio Rurale di Santa Sofia|43.92971|11.88887
Presidio rurale di Santa Sofia|43.92972|11.88893`,
  FE: `Sede centrale di Ferrara|44.82638|11.59293
Distaccamento di Cento|44.73783|11.29956
Distaccamento di Codigoro|44.83310|12.12185
Distaccamento di Comacchio|44.68303|12.22398
Distaccamento di Portomaggiore|44.70271|11.81280
Distaccamento volontario di Bondeno|44.89300|11.42348
Distaccamento volontario di Copparo|44.89181|11.81082`,
  FG: `Sede centrale di Foggia|41.44787|15.50954
Distaccamento di Cerignola|41.27059|15.89244
Distaccamento di Deliceto|41.21864|15.38818
Distaccamento di Lucera|41.50168|15.32404
Distaccamento di Manfredonia|41.63686|15.93479
Distaccamento di San Giovanni Rotondo|41.54236|15.71821
Distaccamento di San Severo|41.68454|15.37022
Distaccamento di Vico del Gargano|41.89976|15.95843`,
  FI: `Sede centrale di Firenze|43.77786|11.27227
Direzione regionale Toscana|43.78097|11.26809
Distaccamento aeroportuale di Firenze|43.80277|11.19893
Distaccamento di Barberino|43.98255|11.21384
Distaccamento di Borgo San Lorenzo|43.94343|11.41719
Distaccamento di Empoli|43.70651|10.90569
Distaccamento di Figline Valdarno|43.63629|11.45554
Distaccamento di Firenze Ovest|43.78413|11.18771
Distaccamento di Petrazzi|43.57933|11.00600
Distaccamento di Pontassieve (1)|43.77283|11.42696
Distaccamento di Pontassieve (Vigili del Fuoco di Pontassieve)|43.77273|11.42694
Distaccamento di San Casciano in Val di Pesa|43.66670|11.17869
Distaccamento volontario di Calenzano|43.86016|11.17206
Distaccamento volontario di Marradi|44.08944|11.63547
Nucleo sommozzatori di Firenze|43.77799|11.27150`,
  FM: `Sede centrale di Fermo|43.16753|13.74172
Distaccamento di Amandola|42.97325|13.35926`,
  FR: `Sede centrale di Frosinone|41.63744|13.32958
Distaccamento di Cassino|41.48201|13.80536
Distaccamento di Fiuggi|41.77881|13.22687
Distaccamento di Sora|41.69707|13.57083`,
  GE: `Sede centrale di Genova|44.40880|8.90630
Direzione regionale Liguria|44.40965|8.94110
Distaccamento di Bolzaneto|44.45701|8.90044
Distaccamento di Busalla|44.56904|8.94824
Distaccamento di Chiavari|44.31806|9.34107
Distaccamento di Genova Est "Mario Meloncelli"|44.43437|8.96021
Distaccamento di Multedo|44.42533|8.82670
Distaccamento di Rapallo|44.35404|9.22944
Distaccamento portuale di Genova Gadda|44.40678|8.92118
Distaccamento portuale di Muiltedo|44.42515|8.82669
Nucleo sommozzatori di Genova|44.40863|8.90624
Reparto volo di Genova|44.41432|8.84350`,
  GO: `Sede centrale di Gorizia|45.94029|13.60861
Distaccamento aeroportuale di Ronchi dei Legionari|45.82466|13.47173
Distaccamento di Monfalcone|45.80412|13.54145
Sede stagionale di Grado|45.68027|13.38327`,
  GR: `Sede centrale di Grosseto|42.77832|11.10899
Distaccamento di Arcidosso|42.86904|11.53872
Distaccamento di Follonica|42.92805|10.76307
Distaccamento di Orbetello|42.44859|11.25366
Distaccamento volontario di Manciano|42.60188|11.51818
Distaccamento volontario di Sorano|42.68299|11.71805
Nucleo sommozzatori di Grosseto|42.77836|11.10881
Presidio rurale di Orbetello|42.41886|11.27869
Sede stagionale di Isola del Giglio|42.36523|10.87890`,
  IM: `Sede centrale di Imperia|43.88670|8.02579
Distaccamento di Sanremo|43.82529|7.77277
Distaccamento di Ventimiglia|43.79865|7.60053`,
  IS: `Sede centrale di Isernia|41.58666|14.24064
Distaccamento di Agnone|41.81126|14.38091
Distaccamento volontario di Venafro|41.48688|14.05275
Presidio di Macchiagodena|41.54882|14.40374`,
  KR: `Sede centrale di Crotone|39.07194|17.11281
Distaccamento Aeroportuale di Sant'Anna|38.99282|17.07797
Distaccamento di Cirò Marina|39.36347|17.12373
Distaccamento di Petilia Policastro|39.09791|16.82042`,
  LC: `Sede centrale di Lecco|45.84208|9.40030
Distaccamento volontario di Bellano|46.03976|9.30156
Distaccamento volontario di Merate|45.69199|9.41310
Distaccamento volontario di Valmadrera|45.84820|9.36331
Sede Amministrativa di Lecco|45.84868|9.39357`,
  LE: `Sede centrale di Lecce|40.34335|18.15793
Distaccamento di Gallipoli|40.06851|18.00682
Distaccamento di Maglie|40.12893|18.29496
Distaccamento di Tricase|39.93710|18.33857
Distaccamento di Veglie|40.34403|17.96906
Distaccamento volontario di Ugento|39.92596|18.17024
Nuova Sede di Lecce|40.33596|18.12823`,
  LI: `Sede centrale di Livorno|43.53531|10.32476
Distaccamento di Cecina|43.31085|10.53661
Distaccamento di Portoferraio|42.80447|10.31341
Distaccamento portuale di Livorno|43.55041|10.30266
Distaccamento volontario di Campo nell'Elba|42.76394|10.23448
Distaccamento volontario di Collesalvetti|43.59981|10.37676
Distaccamento volontario di Crocino|43.52808|10.45876
Nucleo sommozzatori di Livorno|43.55034|10.30269
Reparto volo di Cecina|43.27853|10.51597`,
  LO: `Sede centrale di Lodi|45.29594|9.52168
Distaccamento volontario di Casalpusterlengo|45.17782|9.65063
Distaccamento volontario di Sant'Angelo Lodigiano|45.23242|9.41173`,
  LT: `Sede centrale di Latina|41.47460|12.90306
Distaccamento di Aprilia|41.57965|12.66271
Distaccamento di Castelforte|41.28956|13.83296
Distaccamento di Gaeta|41.23249|13.56801
Distaccamento di Terracina|41.29945|13.22632`,
  LU: `Sede centrale di Lucca|43.85261|10.51770
Distaccamento di Castelnuovo di Garfagnana (1)|44.12673|10.40407
Distaccamento di Lido di Camaiore|43.93436|10.21587
Distaccamento di Viareggio|43.87023|10.26048
Presidio Acquatico di Camaiore|43.90391|10.21579`,
  MB: `Sede centrale di Monza|45.57911|9.26091
Distaccamento di Desio|45.61526|9.19807
Distaccamento di Seregno|45.65067|9.20149
Distaccamento volontario di Bovisio Masciago|45.60967|9.16832
Distaccamento volontario di Carate Brianza|45.67401|9.23048
Distaccamento volontario di Lazzate|45.66880|9.07861
Distaccamento volontario di Lissone|45.61834|9.24635
Distaccamento volontario di Seregno|45.65066|9.20157
Distaccamento volontario di Vimercate|45.60710|9.36543`,
  MC: `Sede centrale di Macerata|43.29303|13.42043
Distaccamento di Camerino|43.13056|13.05305
Distaccamento di Civitanova Marche|43.29625|13.73626
Distaccamento di Tolentino|43.22458|13.31926
Distaccamento di Visso|42.93255|13.08071
Distaccamento volontario di Apiro|43.39113|13.13077`,
  ME: `Sede centrale di Messina|38.17632|15.55021
Distaccamento di Cittadino Messina Nord|38.21723|15.56272
Distaccamento di Letojanni|37.88082|15.30090
Distaccamento di Lipari|38.47693|14.95670
Distaccamento di Milazzo|38.20711|15.25599
Distaccamento di Patti|38.15411|14.96426
Distaccamento di Sant'Agata Militello|38.07121|14.64696
Distaccamento Misto di Roccalumera|37.97940|15.39898
Distaccamento portuale di Messina|38.19576|15.56963
Distaccamento portuale di Milazzo|38.21928|15.24360
Distaccamento volontario di Frazzanò|38.06854|14.74050
Distaccamento volontario di Mistretta|37.92455|14.35947
Distaccamento volontario di Moio Alcantara|37.90595|15.05289
Distaccamento volontario di Santo Stefano di Camastra|38.01452|14.35738
Distaccamento volontario di Villafranca Tirrena|38.24475|15.44373`,
  MI: `Sede centrale di Milano|45.48477|9.17288
Direzione regionale Lombardia|45.46506|9.17980
Distaccamento aeroportuale di Milano Linate|45.44334|9.28103
Distaccamento Cittadino Benedetto Marcello|45.48019|9.20675
Distaccamento Cittadino Cuoco|45.45035|9.22339
Distaccamento Cittadino Darwin|45.44514|9.17586
Distaccamento Cittadino Sardegna|45.46558|9.15360
Distaccamento di Gorgonzola|45.52597|9.41080
Distaccamento di Legnano|45.59851|8.92575
Distaccamento di Rho|45.53389|9.03062
Distaccamento di Sesto San Giovanni|45.53541|9.22450
Distaccamento volontario di Abbiategrasso|45.40189|8.91291
Distaccamento volontario di Corbetta|45.46479|8.91061
Distaccamento volontario di Garbagnate Milanese|45.57483|9.07117
Distaccamento volontario di Inveruno|45.51118|8.85649
Distaccamento volontario di Magenta|45.46890|8.88964
Distaccamento volontario di Melegnano|45.35705|9.31820
Distaccamento volontario di Peschiera Borromeo|45.42912|9.29486
Distaccamento volontario di Pieve Emanuele|45.33346|9.18957
Nucleo sommozzatori di Milano|45.48497|9.17329
Polo didattico di Milano|45.46955|9.25031
Uffici amministrativi Milano|45.46589|9.15393`,
  MN: `Sede centrale di Mantova|45.14759|10.79399
Distaccamento di Castiglione delle Stiviere|45.37513|10.51186
Distaccamento di Suzzara|44.99463|10.74448
Distaccamento di Viadana|44.93859|10.51301`,
  MO: `Sede centrale di Modena|44.64472|10.90037
Distaccamento di Carpi|44.77225|10.86499
Distaccamento di Pavullo nel Frignano|44.31801|10.82794
Distaccamento di San Felice sul Panaro|44.82803|11.14702
Distaccamento di Sassuolo|44.55724|10.79895
Distaccamento di Vignola|44.49488|11.00453
Distaccamento volontario di Fanano|44.20578|10.79137
Distaccamento volontario di Finale Emilia|44.83720|11.27551
Distaccamento volontario di Frassinoro|44.29490|10.57367
Distaccamento volontario di Mirandola|44.89050|11.07711
Distaccamento volontario di Pievepelago|44.20578|10.62231`,
  MS: `Sede centrale di Massa - Carrara|44.02569|10.09812
Distaccamento di Aulla|44.21756|9.96583
Distaccamento di Carrara|44.05120|10.04805`,
  MT: `Sede centrale di Matera|40.66269|16.59558
Distaccamento di Ferrandina|40.48969|16.49006
Distaccamento di Policoro|40.21245|16.68030
Distaccamento di Tinchi|40.36120|16.65854
Distaccamento volontario di Montalbano Jonico|40.28598|16.58406
Presidio rurale di Stigliano|40.33973|16.22895`,
  NA: `Sede centrale di Napoli|40.86550|14.29231
Cittadino Centro Storico|40.85056|14.25413
Direzione regionale Campania|40.85081|14.25406
Distaccamento aeroportuale di Napoli|40.88510|14.29527
Distaccamento Cittadino Orientale|40.87170|14.28574
Distaccamento Cittadino Pianura|40.85426|14.16563
Distaccamento Cittadino Ponticelli|40.86088|14.34726
Distaccamento Cittadino Scampia|40.89992|14.23285
Distaccamento Cittadino Vomero|40.85268|14.21770
Distaccamento di Afragola|40.93823|14.31324
Distaccamento di Capomiseno|40.78830|14.07797
Distaccamento di Capri|40.55094|14.23561
Distaccamento di Castellammare di Stabia|40.70013|14.48864
Distaccamento di Giugliano in Campania|40.93250|14.03911
Distaccamento di Ischia|40.73181|13.94425
Distaccamento di Nola|40.95406|14.48735
Distaccamento di Pozzuoli|40.87575|14.09998
Distaccamento di Sorrento|40.63137|14.41620
Distaccamento di Torre del Greco|40.78948|14.35997
Distaccamento Mostra|40.82083|14.18000
Distaccamento portuale di Calata Marinella|40.84370|14.27672
Nucleo sommozzatori di Calata Marinella|40.84367|14.27683`,
  NO: `Sede centrale di Novara|45.43045|8.60529
Distaccamento di Arona|45.75051|8.54774
Distaccamento volontario di Borgomanero|45.70820|8.47109
Distaccamento volontario di Oleggio|45.59645|8.64242
Distaccamento volontario di Romagnano Sesia|45.63084|8.38545`,
  NU: `Sede centrale di Nuoro|40.32053|9.30387
Distaccamento di Lanusei|39.88112|9.55053
Distaccamento di Macomer|40.26575|8.77653
Distaccamento di Siniscola|40.55034|9.67415
Distaccamento di Sorgono|40.02288|9.09574
Distaccamento di Tortolì (Via Baccasara)|39.93106|9.68567
Sede stagionale di Gennargentu - Monte Ortobene|40.27518|9.40945
Sede stagionale di Orosei|40.37770|9.69740
Sede stagionale di Plenargia|40.61730|9.74486
Sede stagionale di San Teodoro|40.78030|9.65740`,
  OR: `Sede centrale di Oristano|39.89176|8.59712
Distaccamento di Abbasanta|40.13569|8.81387
Distaccamento di Ales|39.77022|8.81421
Distaccamento di Cuglieri|40.18912|8.56076`,
  PA: `Sede centrale di Palermo|38.11884|13.35753
Direzione regionale Sicilia|38.12288|13.35769
Distaccamento aeroportuale di Palermo|38.18372|13.09935
Distaccamento Cittadino Brancaccio|38.09235|13.40635
Distaccamento Cittadino Nord 1|38.16362|13.32864
Distaccamento Cittadino Nord 2 - Autoparco CMR|38.16604|13.30824
Distaccamento Cittadino Sud|38.10963|13.31192
Distaccamento di Corleone|37.82191|13.28980
Distaccamento di Partinico|38.05047|13.12385
Distaccamento di Petralia Soprana|37.78882|14.10904
Distaccamento di Termini Imerese|37.97660|13.68562
Distaccamento portuale di Palermo|38.13470|13.36356
Distaccamento volontario di Camporeale|37.89255|13.09649
Distaccamento volontario di Carini|38.15302|13.19845
Distaccamento volontario di Prizzi|37.72071|13.44105
Distaccamento volontario di Ustica|38.70973|13.19382
Distaccamento volontario di Villafrati|37.90815|13.48140
Nucleo sommozzatori di Palermo|38.13475|13.36368
Reparto volo di Boccadifalco|38.11272|13.31053`,
  PC: `Sede centrale di Piacenza|45.02524|9.68690
Distaccamento di Bobbio|44.75735|9.38250
Distaccamento di Castel San Giovanni|45.06986|9.44233
Distaccamento di Fiorenzuola d'Arda|44.92424|9.91427`,
  PD: `Direzione regionale Veneto e Trentino Alto Adige|45.40749|11.88471
Distaccamento di Borgoricco|45.53818|11.94917
Distaccamento di Cittadella|45.65201|11.78427
Distaccamento di Este|45.22457|11.64064
Distaccamento di Piove di Sacco|45.30054|12.03193
Sede Centrale di Padova|45.40874|11.90830`,
  PE: `Sede centrale di Pescara|42.45250|14.22099
Distaccamento aeroportuale di Pescara|42.42957|14.18552
Distaccamento di Alanno|42.29342|14.02168
Distaccamento di Penne|42.45058|13.93411
Distaccamento volontario di Lettomanoppello|42.23834|14.03726
Distaccamento volontario di Montesilvano|42.50427|14.14101
Distaccamento volontario di Popoli|42.15889|13.82921
Presidio AIB di Popoli|42.17201|13.83321
Reparto volo di Pescara|42.44226|14.18833`,
  PG: `Sede centrale di Perugia|43.09073|12.36345
Direzione regionale Umbria|43.10550|12.39205
Distaccamento aeroportuale di Perugia|43.09841|12.50607
Distaccamento di Assisi|43.05699|12.63105
Distaccamento di Città di Castello|43.46571|12.23011
Distaccamento di Foligno|42.96893|12.70130
Distaccamento di Gualdo Tadino|43.17641|12.78527
Distaccamento di Gubbio|43.35353|12.56310
Distaccamento di Norcia|42.78015|13.09687
Distaccamento di Perugia Città|43.10539|12.39200
Distaccamento di Spoleto|42.75429|12.74962
Distaccamento di Todi|42.77313|12.42896
Distaccamento volontario di Canale|42.96271|12.00005
Distaccamento volontario di Castiglione del Lago|43.12347|12.05152
Distaccamento volontario di Sellano|42.89574|12.91069`,
  PI: `Sede centrale di Pisa|43.70929|10.41081
Distaccamento aeroportuale di Pisa|43.69724|10.39615
Distaccamento di Cascina|43.67332|10.56472
Distaccamento di Saline di Volterra|43.35696|10.81364
Distaccamento volontario di Lari|43.56559|10.59412
Distaccamento volontario di Ponsacco|43.62710|10.62477
Distaccamento volontario di Pontedera|43.66415|10.61606
Distaccamento volontario di San Miniato Basso|43.69014|10.82351
Sede stagionale di Base Nautica di Lungarno Guadalongo|43.70684|10.40932`,
  PN: `Sede centrale di Pordenone|45.97131|12.66125
Distaccamento di Maniago|46.15868|12.72387
Distaccamento di Sacile|45.96735|12.53567
Distaccamento di San Vito al Tagliamento|45.91996|12.86532
Distaccamento di Spilimbergo|46.11148|12.88309`,
  PO: `Sede centrale di Prato|43.85848|11.06617
Distaccamento di Montemurlo|43.92084|11.03185
Distaccamento volontario di Vaiano|43.95633|11.13511`,
  PR: `Sede centrale di Parma|44.78589|10.30310
Distaccamento aeroportuale di Parma|44.81897|10.29700
Distaccamento di Fidenza|44.86138|10.06623
Distaccamento di Langhirano|44.62408|10.27027
Distaccamento volontario di Borgotaro|44.48376|9.76460`,
  PT: `Sede centrale di Pistoia|43.92169|10.92278
Distaccamento di Montecatini Terme|43.87080|10.77778
Distaccamento di San Marcello - Piteglio|44.04817|10.80999
Sede di Pescia|43.89456|10.68727`,
  PU: `Sede centrale di Pesaro|43.91093|12.89007
Distaccamento di Cagli|43.54729|12.65672
Distaccamento di Fano|43.82919|12.99808
Distaccamento di Macerata Feltria|43.79185|12.44867
Distaccamento di Urbino|43.74020|12.63024`,
  PV: `Sede centrale di Pavia|45.18915|9.16910
Distaccamento di Broni|45.06383|9.25686
Distaccamento di Vigevano|45.32292|8.85563
Distaccamento di Voghera|44.98399|8.99102
Distaccamento volontario di Belgioioso|45.16030|9.30270
Distaccamento volontario di Casorate Primo|45.30239|9.00774
Distaccamento volontario di Garlasco|45.19725|8.91678
Distaccamento volontario di Mede|45.10148|8.73460
Distaccamento volontario di Mortara|45.24470|8.71266
Distaccamento volontario di Robbio|45.28837|8.59234
Distaccamento volontario di Varzi|44.82397|9.18193`,
  PZ: `Sede centrale di Potenza|40.64471|15.83302
Direzione regionale Basilicata|40.64401|15.83264
Distaccamento di Lauria|40.05954|15.85008
Distaccamento di Melfi|40.99764|15.63537
Distaccamento di Palazzo San Gervasio|40.93253|15.98532
Distaccamento di Pescopagano|40.83812|15.38596
Distaccamento di Villa d'Agri|40.35509|15.82085
Distaccamento volontario di San Chirico Raparo|40.19209|16.07720
Distaccamento volontario di Terranova di Pollino|39.98063|16.29313
Sede stagionale di Maratea|39.99582|15.71129
Sede stagionale di Senise|40.13253|16.31326
Sede stagionale-Misto di Viggianello|39.99901|16.06079`,
  RA: `Sede centrale di Ravenna|44.40813|12.18910
Distaccamento di Faenza|44.28862|11.88715
Distaccamento di Lugo|44.42444|11.91415
Distaccamento portuale di Ravenna|44.43349|12.23110`,
  RC: `Sede centrale di Reggio di Calabria|38.08997|15.64608
Distaccamento aeroportuale di Reggio di Calabria|38.07297|15.65519
Distaccamento di Bianco|38.08599|16.14470
Distaccamento di Melito di Porto Salvo|37.92229|15.76537
Distaccamento di Monasterace|38.43891|16.57425
Distaccamento di Palmi|38.35904|15.85848
Distaccamento di Polistena|38.40922|16.07759
Distaccamento di Siderno|38.26056|16.28549
Distaccamento di Villa San Giovanni|38.20549|15.63564
Distaccamento portuale di Gioia Tauro|38.44085|15.90529
Distaccamento volontario di Bagnara Calabra|38.29258|15.81285
Distaccamento volontario di Gambarie|38.16679|15.83522
Nucleo sommozzatori di Reggio Calabria|38.12242|15.64792`,
  RE: `Sede centrale di Reggio Emilia|44.68763|10.61809
Distaccamento di Castelnovo ne' Monti|44.43852|10.40377
Distaccamento di Guastalla|44.91799|10.66464
Distaccamento di Sant'Ilario d'Enza|44.76394|10.45488
Distaccamento volontario di Luzzara|44.94704|10.70770
Distaccamento volontario di Ventasso|44.34719|10.27626
Presidio rurale di Villa Minozzo|44.36318|10.46597`,
  RG: `Sede centrale di Ragusa|36.92407|14.71918
Distaccamento aeroportuale di Comiso|36.99889|14.60788
Distaccamento di Modica|36.83662|14.78118
Distaccamento di Vittoria|36.94909|14.51342
Distaccamento volontario di Santa Croce Camerina|36.82084|14.52061`,
  RI: `Sede centrale di Rieti|42.39600|12.85873
Distaccamento di Poggio Mirteto|42.25675|12.64053
Distaccamento di Posta|42.52126|13.09609`,
  RM: `Sede centrale di Roma|41.90006|12.49118
Centro Aviazione|41.79189|12.59461
Direzione regionale Lazio|41.87482|12.40716
Distaccamento aeroportuale di Ciampino|41.79780|12.59181
Distaccamento aeroportuale di Fiumicino Centrale|41.79046|12.24900
Distaccamento aeroportuale di Fiumicino Delta|41.80245|12.25954
Distaccamento aeroportuale di Fiumicino Est|41.82824|12.26311
Distaccamento aeroportuale di Fiumicino Ovest|41.79779|12.23836
Distaccamento Cittadino di Monte Mario|41.93685|12.41891
Distaccamento Cittadino Fluviale|41.91413|12.47221
Distaccamento di Anzio|41.46139|12.62383
Distaccamento di Bracciano|42.09131|12.18345
Distaccamento di Cerveteri|41.97832|12.06429
Distaccamento di Civitavecchia|42.09670|11.78879
Distaccamento di Colleferro|41.73071|13.00633
Distaccamento di Frascati|41.80989|12.68460
Distaccamento di La Pisana - USAR|41.87537|12.40721
Distaccamento di La Rustica|41.90932|12.61411
Distaccamento di Montelibretti|42.14839|12.64797
Distaccamento di Nomentano|41.94140|12.54643
Distaccamento di Ostia|41.73039|12.28027
Distaccamento di Ostiense|41.87842|12.47904
Distaccamento di Palestrina|41.84056|12.86959
Distaccamento di Pomezia|41.66521|12.50820
Distaccamento di Prati|41.91883|12.46402
Distaccamento di Roma EUR|41.83293|12.46513
Distaccamento di Subiaco|41.93202|13.07254
Distaccamento di Tivoli|41.95714|12.76935
Distaccamento di Tuscolano I|41.88143|12.51837
Distaccamento di Tuscolano II|41.86398|12.55482
Distaccamento di Velletri|41.67788|12.78075
Distaccamento portuale di Civitavecchia|42.09658|11.78872
Istituto Superiore Antincendi|41.87062|12.47471
Nucleo sommozzatori di Roma|41.87176|12.47302
Reparto volo di Roma|41.79196|12.59438
Sede stagionale di Castel Porziano|41.71474|12.32073
Sede stagionale di Torvaianica|41.63034|12.45196`,
  RN: `Sede centrale di Rimini|44.03687|12.59631
Distaccamento aeroportuale di Rimini|44.02092|12.62030
Distaccamento di Cattolica|43.96596|12.72398
Distaccamento di Novafeltria|43.90750|12.29426
Sede stagionale di Bellaria|44.12794|12.47448`,
  RO: `Sede centrale di Rovigo|45.07627|11.80428
Distaccamento di Adria|45.05010|12.06878
Distaccamento di Castelmassa|45.02195|11.30294
Presidio rurale di Rosolina|45.09566|12.32684`,
  SA: `Sede centrale di Salerno|40.66555|14.80970
Distaccamento aeroportuale di Pontecagnano Faiano|40.61594|14.91038
Distaccamento Cittadino di Salerno Città|40.67769|14.75125
Distaccamento di Agropoli|40.38940|15.02803
Distaccamento di Eboli|40.61153|15.04729
Distaccamento di Giffoni Valle Piana|40.70975|14.94208
Distaccamento di Maiori|40.65731|14.64234
Distaccamento di Mercato San Severino|40.77412|14.74310
Distaccamento di Nocera Inferiore|40.74793|14.62438
Distaccamento di Roscigno|40.40003|15.34265
Distaccamento di Sala Consilina|40.41815|15.55880
Distaccamento di Santa Marina in Policastro|40.07425|15.51407
Distaccamento di Sarno|40.81628|14.60238
Distaccamento di Vallo della Lucania|40.22670|15.26315
Reparto volo di Salerno|40.62470|14.91331`,
  SI: `Sede centrale di Siena|43.30234|11.37169
Distaccamento di Montalcino|43.05299|11.50461
Distaccamento di Montepulciano|43.09631|11.78704
Distaccamento di Piancastagnaio|42.85288|11.68844
Distaccamento di Poggibonsi|43.45302|11.15027`,
  SO: `Sede centrale di Sondrio|46.16231|9.86101
Distaccamento di Mese|46.31281|9.38597
Distaccamento di Morbegno|46.14310|9.57599
Distaccamento di Tirano|46.21842|10.18222
Distaccamento di Valdisotto|46.44799|10.36534
Distaccamento volontario di Aprica|46.15337|10.14940
Distaccamento volontario di Campodolcino|46.40228|9.35370
Distaccamento volontario di Chiesa in Valmalenco|46.26354|9.85122
Distaccamento volontario di Grosio|46.40208|9.35410
Distaccamento volontario di Grosotto|46.27990|10.25894
Distaccamento volontario di Livigno|46.52940|10.13704
Distaccamento volontario di Madesimo|46.43604|9.35793
Distaccamento volontario di Mese|46.31291|9.38602
Distaccamento volontario di Morbegno|46.14310|9.57606
Distaccamento volontario di Ponte In Valtellina|46.17359|9.97985
Distaccamento volontario di Ponte in Valtellina|46.17365|9.97968
Distaccamento volontario di Talamona|46.13920|9.61504
Distaccamento volontario di Tirano|46.21851|10.18214
Distaccamento volontario di Tresivio|46.17529|9.94487
Distaccamento volontario di Valdisotto|46.44802|10.36541`,
  SP: `Sede centrale di La Spezia|44.11632|9.82932
Distaccamento di Brugnato|44.23789|9.72834
Distaccamento portuale di La Spezia|44.10551|9.83870
Distaccamento volontario di Levanto|44.17373|9.63269
Nucleo sommozzatori di La Spezia|44.11625|9.82923`,
  SR: `Sede centrale di Siracusa|37.07788|15.28729
Sede centrale in costruzione di Siracusa|37.09073|15.26127
Distaccamento di Augusta|37.25622|15.21294
Distaccamento di Lentini|37.29967|14.98832
Distaccamento di Noto|36.88208|15.07853
Distaccamento di Pachino|36.72258|15.08521
Distaccamento di Palazzolo Acreide|37.06823|14.91074
Distaccamento di Priolo Gargallo|37.14635|15.18715
Distaccamento portuale di Siracusa (Augusta)|37.23248|15.21799
Distaccamento volontario di Sortino|37.16717|15.03102`,
  SS: `Sede centrale di Sassari|40.71833|8.57116
Distaccamento aeroportuale di Alghero|40.63260|8.29577
Distaccamento aeroportuale di Olbia|40.90168|9.51309
Distaccamento di Alghero|40.57708|8.32161
Distaccamento di Arzachena|41.06942|9.44931
Distaccamento di Bono|40.41036|9.03978
Distaccamento di La Maddalena|41.21771|9.42859
Distaccamento di Olbia|40.96031|9.48702
Distaccamento di Ozieri (Piazza Giuseppe Garibaldi)|40.58129|9.00896
Distaccamento di Porto Torres|40.84009|8.39360
Distaccamento di Tempio Pausania (1)|40.90165|9.10977
Distaccamento portuale di Porto Torres|40.84016|8.39338
Nucleo sommozzatori di Porto Torres|40.84010|8.39382
Presidio Acquatico di Stintino|40.93837|8.22811
Presidio rurale di Santa Teresa Gallura|41.23375|9.18839
Reparto volo di Alghero|40.63350|8.29549
Sede stagionale di Valledoria (1)|40.92794|8.82234`,
  SV: `Sede centrale di Savona|44.29214|8.45547
Distaccamento aeroportuale di Villanova d'Albenga|44.04550|8.12238
Distaccamento di Albenga|44.04092|8.21055
Distaccamento di Cairo Montenotte|44.40396|8.27865
Distaccamento di Finale Ligure|44.18123|8.31249
Distaccamento di Varazze|44.36756|8.60147
Distaccamento portuale di Savona|44.31500|8.49078
Distaccamento volontario di Borghetto Santo Spirito|44.11158|8.24528
Distaccamento volontario di Sassello|44.48043|8.49047`,
  TA: `Sede centrale di Martina Franca|40.68969|17.32466
Sede centrale di Taranto|40.44342|17.26483
Distaccamento aeroportuale di Grottaglie|40.51521|17.39942
Distaccamento di Castellaneta|40.60948|16.94336
Distaccamento di Manduria|40.40097|17.61553
Distaccamento di Martinelli|40.48323|17.22675
Distaccamento portuale di Taranto|40.47754|17.19708
Nucleo sommozzatori di Taranto|40.47756|17.19722
Sede stagionale di Castellaneta Marina|40.47387|16.93555`,
  TE: `Sede centrale di Teramo|42.65667|13.69565
Distaccamento di Nereto|42.81244|13.82641
Distaccamento di Roseto degli Abruzzi|42.66097|14.02657
Nucleo sommozzatori di Teramo|42.65669|13.69584`,
  TN: `Sede centrale di Trento|46.07648|11.12245
Distaccamento di Madonna di Campiglio|46.21912|10.82226
Distaccamento di San Lorenzo in Banale|46.07993|10.91270
Distaccamento volontario di Ala|45.75814|11.00127
Distaccamento volontario di Albiano|46.14002|11.19369
Distaccamento volontario di Aldeno|45.98181|11.09223
Distaccamento volontario di Amblar|46.39555|11.14579
Distaccamento volontario di Andalo|46.16294|10.99985
Distaccamento volontario di Arco|45.91465|10.89171
Distaccamento volontario di Avio|45.73891|10.94939
Distaccamento volontario di Banco|46.37455|11.06780
Distaccamento volontario di Baselga del Bondone|46.07937|11.04744
Distaccamento volontario di Baselga di Piné|46.12763|11.24385
Distaccamento volontario di Bedollo|46.16408|11.30640
Distaccamento volontario di Bersone|45.94404|10.63296
Distaccamento volontario di Besenello|45.94712|11.10539
Distaccamento volontario di Bezzecca|45.89635|10.71869
Distaccamento volontario di Bieno|46.08091|11.55753
Distaccamento volontario di Bleggio Inferiore|46.03139|10.85025
Distaccamento volontario di Bleggio Superiore|46.02517|10.81879
Distaccamento volontario di Bocenago|46.11846|10.75948
Distaccamento volontario di Bolbeno e Zuclo|46.03498|10.75144
Distaccamento volontario di Bondo|46.00083|10.69296
Distaccamento volontario di Bondone|45.80539|10.55133
Distaccamento volontario di Bondone - Baitoni|45.80884|10.53935
Distaccamento volontario di Borgo Valsugana|46.05208|11.46895
Distaccamento volontario di Bosentino|46.00179|11.22539
Distaccamento volontario di Breguzzo|46.00779|10.69991
Distaccamento volontario di Brentonico|45.81867|10.95435
Distaccamento volontario di Bresimo|46.41172|10.97050
Distaccamento volontario di Brez|46.43265|11.10863
Distaccamento volontario di Brione|45.89439|10.58944
Distaccamento volontario di Caderzone Terme|46.12911|10.75605
Distaccamento volontario di Cadine|46.08944|11.06740
Distaccamento volontario di Cagnò|46.39341|11.04325
Distaccamento volontario di Calavino|46.04937|10.98776
Distaccamento volontario di Calceranica al Lago|46.00138|11.24479
Distaccamento volontario di Caldes|46.36563|10.93758
Distaccamento volontario di Caldonazzo|45.99324|11.26017
Distaccamento volontario di Calliano|45.93460|11.09196
Distaccamento volontario di Campitello di Fassa|46.47512|11.74444
Distaccamento volontario di Campodenno|46.25957|11.02776
Distaccamento volontario di Canal San Bovo|46.15578|11.73340
Distaccamento volontario di Canazei|46.46988|11.77817
Distaccamento volontario di Capriana|46.26569|11.34024
Distaccamento volontario di Carano|46.28801|11.44475
Distaccamento volontario di Carisolo|46.16765|10.75845
Distaccamento volontario di Carzano|46.06798|11.49338
Distaccamento volontario di Casez|46.37595|11.07583
Distaccamento volontario di Castel Condino|45.91647|10.60243
Distaccamento volontario di Castelfondo|46.45632|11.11855
Distaccamento volontario di Castello di Fiemme|46.28218|11.43623
Distaccamento volontario di Castello Tesino|46.06896|11.62607
Distaccamento volontario di Castelnuovo|46.05171|11.49366
Distaccamento volontario di Cavalese|46.28857|11.46468
Distaccamento volontario di Cavareno|46.40836|11.13544
Distaccamento volontario di Cavedago|46.18478|11.03488
Distaccamento volontario di Cavedine|45.99983|10.98002
Distaccamento volontario di Cavizzana|46.36822|10.95800
Distaccamento volontario di Cembra|46.17385|11.22296
Distaccamento volontario di Centa San Nicolò|45.96898|11.23300
Distaccamento volontario di Cimego|45.91831|10.62678
Distaccamento volontario di Cimone|45.97836|11.07186
Distaccamento volontario di Cinte Tesino|46.05453|11.61645
Distaccamento volontario di Cis|46.39787|11.00716
Distaccamento volontario di Civezzano|46.08680|11.20169
Distaccamento volontario di Cles|46.35313|11.02765
Distaccamento volontario di Cloz|46.41895|11.08752
Distaccamento volontario di Cognola|46.07457|11.14384
Distaccamento volontario di Commezzadura|46.32115|10.83914
Distaccamento volontario di Concei|45.90437|10.72985
Distaccamento volontario di Condino|45.88276|10.59600
Distaccamento volontario di Coredo|46.34813|11.08155
Distaccamento volontario di Croviana|46.34857|10.90640
Distaccamento volontario di Cunevo|46.28551|11.03480
Distaccamento volontario di Daiano|46.30113|11.45107
Distaccamento volontario di Dambel|46.40335|11.09143
Distaccamento volontario di Daone|45.94626|10.61817
Distaccamento volontario di Denno|46.27366|11.04838
Distaccamento volontario di Dimaro|46.32800|10.87817
Distaccamento volontario di Don|46.38967|11.13567
Distaccamento volontario di Drena|45.97055|10.94427
Distaccamento volontario di Dro|45.95806|10.90536
Distaccamento volontario di Faedo|46.19230|11.16278
Distaccamento volontario di Fai della Paganella|46.18604|11.07516
Distaccamento volontario di Faver|46.18100|11.23620
Distaccamento volontario di Fiavè|46.00393|10.84607
Distaccamento volontario di Fierozzo|46.10893|11.32033
Distaccamento volontario di Flavon|46.29949|11.03017
Distaccamento volontario di Folgaria|45.91389|11.17136
Distaccamento volontario di Fondo|46.43733|11.13849
Distaccamento volontario di Fornace|46.11964|11.21316
Distaccamento volontario di Frassilongo|46.08559|11.29317
Distaccamento volontario di Gardolo|46.10760|11.09898
Distaccamento volontario di Garniga Terme|46.00147|11.08560
Distaccamento volontario di Giovo|46.15710|11.15134
Distaccamento volontario di Giustino e Massimeno|46.14940|10.76856
Distaccamento volontario di Grigno|46.01572|11.63534
Distaccamento volontario di Grumes|46.22363|11.29333
Distaccamento volontario di Imer|46.14929|11.79662
Distaccamento volontario di Isera|45.88027|11.01217
Distaccamento volontario di Ivano – Fracena|46.05812|11.53197
Distaccamento volontario di Lardaro|45.97134|10.66237
Distaccamento volontario di Lasino|46.02650|10.98172
Distaccamento volontario di Lavarone|45.93860|11.25749
Distaccamento volontario di Lavis|46.14343|11.10905
Distaccamento volontario di Ledro (Vigili del Fuoco Valle di Ledro)|45.89241|10.72400
Distaccamento volontario di Ledro (VVF Volontari Molina di Ledro)|45.87165|10.77944
Distaccamento volontario di Levico Terme|46.01150|11.29704
Distaccamento volontario di Lisignago|46.15923|11.19156
Distaccamento volontario di Livo|46.40361|11.01644
Distaccamento volontario di Lomaso|46.03511|10.87401
Distaccamento volontario di Lona - Lases|46.15121|11.22396
Distaccamento volontario di Luserna|45.92357|11.32339
Distaccamento volontario di Malgolo|46.37901|11.08957
Distaccamento volontario di Malosco|46.43545|11.14438
Distaccamento volontario di Malé|46.35163|10.91732
Distaccamento volontario di Mattarello|46.00642|11.12913
Distaccamento volontario di Mazzin di Fassa|46.46209|11.71524
Distaccamento volontario di MeaNO|46.12646|11.11613
Distaccamento volontario di Mezzana|46.31450|10.79659
Distaccamento volontario di Mezzano|46.15233|11.80562
Distaccamento volontario di Mezzocorona|46.21443|11.12273
Distaccamento volontario di Mezzolombardo|46.20621|11.09551
Distaccamento volontario di Moena|46.37388|11.65546
Distaccamento volontario di Molina di Fiemme|46.27332|11.41811
Distaccamento volontario di Molveno|46.14250|10.96387
Distaccamento volontario di Monclassico|46.33277|10.88648
Distaccamento volontario di Montagne|46.05905|10.75170
Distaccamento volontario di Monte di Mezzocorona|46.22483|11.12330
Distaccamento volontario di Mori|45.84889|10.98180
Distaccamento volontario di Nanno|46.31321|11.04768
Distaccamento volontario di Nave San Rocco|46.16697|11.10694
Distaccamento volontario di Nogaredo|45.91085|11.02120
Distaccamento volontario di Nomi|45.92809|11.07116
Distaccamento volontario di Novaledo|46.02260|11.36515
Distaccamento volontario di Ospedaletto|46.04131|11.55426
Distaccamento volontario di Ossana|46.31211|10.73264
Distaccamento volontario di Padergnone|46.05919|10.99067
Distaccamento volontario di Palù del Fersina|46.12992|11.35301
Distaccamento volontario di Panchià|46.28603|11.54129
Distaccamento volontario di Peio|46.34978|10.69508
Distaccamento volontario di Pellizzano|46.30848|10.75664
Distaccamento volontario di Pelugo|46.08823|10.72321
Distaccamento volontario di Pergine Valsugana|46.06811|11.23247
Distaccamento volontario di Pieve di Bono|45.93885|10.63708
Distaccamento volontario di Pieve Tesino|46.06733|11.60624
Distaccamento volontario di Pinzolo|46.16342|10.76173
Distaccamento volontario di Povo|46.06725|11.15528
Distaccamento volontario di Pozza di Fassa|46.43367|11.68836
Distaccamento volontario di Praso|45.95024|10.63813
Distaccamento volontario di Predazzo|46.30925|11.60402
Distaccamento volontario di Preghena|46.40891|11.01377
Distaccamento volontario di Preore|46.04501|10.75232
Distaccamento volontario di Prezzo|45.93322|10.63140
Distaccamento volontario di Primiero|46.17014|11.82311
Distaccamento volontario di Rabbi|46.39932|10.84957
Distaccamento volontario di Ragoli|46.05484|10.78046
Distaccamento volontario di Ravina|46.03819|11.10866
Distaccamento volontario di Revò|46.39446|11.05540
Distaccamento volontario di Riva del Garda|45.88399|10.85235
Distaccamento volontario di Romagnano|46.01667|11.10559
Distaccamento volontario di Romallo|46.39324|11.06651
Distaccamento volontario di Romeno|46.38142|11.10794
Distaccamento volontario di Roncegno Terme|46.04926|11.41173
Distaccamento volontario di Ronchi Valsugana|46.06806|11.43514
Distaccamento volontario di Roncone|45.98058|10.66719
Distaccamento volontario di Ronzo Chienis|45.88738|10.94390
Distaccamento volontario di Ronzone|46.42290|11.14706
Distaccamento volontario di Rovereto|45.88052|11.03237
Distaccamento volontario di Roveré della Luna|46.24952|11.16586
Distaccamento volontario di Ruffré - Mendola|46.41383|11.18038
Distaccamento volontario di Rumo|46.44116|11.01685
Distaccamento volontario di Sagron Mis|46.20451|11.92877
Distaccamento volontario di Samone|46.08205|11.52522
Distaccamento volontario di San Martino di Castrozza|46.26036|11.79822
Distaccamento volontario di San Michele all'Adige|46.19231|11.13412
Distaccamento volontario di Sant'Orsola Terme|46.10912|11.30219
Distaccamento volontario di Sanzeno|46.36495|11.07403
Distaccamento volontario di Sardagna|46.06325|11.09822
Distaccamento volontario di Sarnonico – Seio|46.42116|11.14051
Distaccamento volontario di Scurelle|46.06354|11.50731
Distaccamento volontario di Segonzano|46.18760|11.25884
Distaccamento volontario di Sfruz|46.33830|11.11722
Distaccamento volontario di Smarano|46.34481|11.11336
Distaccamento volontario di Sopramonte|46.06999|11.05543
Distaccamento volontario di Soraga|46.39371|11.66575
Distaccamento volontario di Sover|46.22132|11.31566
Distaccamento volontario di Spera|46.06813|11.51121
Distaccamento volontario di Spiazzo|46.10307|10.74104
Distaccamento volontario di Spormaggiore|46.21870|11.04835
Distaccamento volontario di Sporminore|46.23724|11.02177
Distaccamento volontario di Stenico|46.04912|10.85619
Distaccamento volontario di Storo|45.84837|10.57305
Distaccamento volontario di Strembo|46.11691|10.75394
Distaccamento volontario di Strigno|46.07043|11.52154
Distaccamento volontario di Taio|46.31532|11.06751
Distaccamento volontario di Tassullo|46.33278|11.05303
Distaccamento volontario di Telve|46.06860|11.47762
Distaccamento volontario di Telve di Sopra|46.07083|11.47264
Distaccamento volontario di Tenna|46.01239|11.26796
Distaccamento volontario di Tenno|45.91914|10.83197
Distaccamento volontario di Terlago|46.09606|11.04580
Distaccamento volontario di Terragnolo|45.87784|11.15582
Distaccamento volontario di Terres|46.30872|11.02375
Distaccamento volontario di Terzolas|46.36273|10.93101
Distaccamento volontario di Tesero|46.28783|11.51012
Distaccamento volontario di Tezzed Valsugana|45.99065|11.67125
Distaccamento volontario di Tiarno di Sopra|45.88962|10.67198
Distaccamento volontario di Tiarno di Sotto|45.89374|10.68751
Distaccamento volontario di Tione di Trento|46.03621|10.73291
Distaccamento volontario di Ton|46.26698|11.08559
Distaccamento volontario di Torcegno|46.07585|11.45104
Distaccamento volontario di Trambileno|45.86957|11.07367
Distaccamento volontario di Tres|46.31996|11.09581
Distaccamento volontario di Tuennp|46.33441|11.03169
Distaccamento volontario di Valda|46.20715|11.26688
Distaccamento volontario di Valfloriana|46.24606|11.34695
Distaccamento volontario di Vallarsa|45.79398|11.10722
Distaccamento volontario di Varena|46.30310|11.45505
Distaccamento volontario di Vattaro|45.99306|11.22014
Distaccamento volontario di Vermiglio|46.29459|10.68908
Distaccamento volontario di Vervò|46.30823|11.11806
Distaccamento volontario di Vezzano (Vigili del fuoco volontari di Vezzano)|46.07506|10.99518
Distaccamento volontario di Vignola Falesina|46.04494|11.27650
Distaccamento volontario di Vigo - Darè|46.07973|10.72305
Distaccamento volontario di Vigo di Fassa|46.42039|11.67273
Distaccamento volontario di Vigolo Baselga|46.08067|11.04275
Distaccamento volontario di Vigolo Vattaro|46.00290|11.19724
Distaccamento volontario di Villa Agnedo|46.05563|11.52577
Distaccamento volontario di Villa Lagarina|45.91883|11.03190
Distaccamento volontario di Villa Rendena|46.06124|10.71180
Distaccamento volontario di Villazzano|46.05077|11.14445
Distaccamento volontario di Volano|45.91913|11.06534
Distaccamento volontario di Zambana|46.15126|11.09807
Distaccamento volontario di Ziano di Fiemme|46.28393|11.56349
Polo Didattico Scuola Provinciale Antincendi di Trento|45.85174|11.01663
Reparto volo di Trento|46.02733|11.12667`,
  TO: `Sede centrale di Torino|45.08844|7.64937
Direzione regionale Piemonte|45.05187|7.62024
Distaccamento aeroportuale di Torino Caselle|45.20581|7.64627
Distaccamento di Chieri|45.01399|7.83389
Distaccamento di Grugliasco|45.05133|7.62013
Distaccamento di Ivrea|45.45097|7.86075
Distaccamento di Lingotto|45.01756|7.66320
Distaccamento di Pinerolo|44.88529|7.31488
Distaccamento di Stura|45.12036|7.71325
Distaccamento di Susa|45.14106|7.04479
Distaccamento volontario di Almese|45.11775|7.39637
Distaccamento volontario di Alpignano|45.09498|7.52194
Distaccamento volontario di Avigliana|45.07653|7.39274
Distaccamento volontario di Bardonecchia|45.07404|6.71291
Distaccamento volontario di Borgone Susa|45.12126|7.23726
Distaccamento volontario di Bosconero|45.26848|7.76102
Distaccamento volontario di Bussoleno (2)|45.13688|7.16143
Distaccamento volontario di Bussoleno (Strada Statale 25 del Moncenisio)|45.13688|7.16143
Distaccamento volontario di Carignano|44.90823|7.67711
Distaccamento volontario di Carmagnola|44.84642|7.71783
Distaccamento volontario di Caselle|45.17602|7.64939
Distaccamento volontario di Castellamonte|45.38138|7.70280
Distaccamento volontario di Chiomonte (Distaccamento Volontari VV.F. di Chiomonte)|45.11808|6.98250
Distaccamento volontario di Chiomonte (Via Asilo Giuseppe Augusto Levis)|45.11806|6.98252
Distaccamento volontario di Chivasso|45.18627|7.89274
Distaccamento volontario di Condove|45.11524|7.31180
Distaccamento volontario di Cuorgnè|45.39010|7.65663
Distaccamento volontario di Giaveno|45.04516|7.36015
Distaccamento volontario di Grugliasco|45.06216|7.57863
Distaccamento volontario di Lanzo Torinese|45.27142|7.47641
Distaccamento volontario di Luserna San Giovanni|44.81601|7.24258
Distaccamento volontario di Mathi|45.24855|7.54180
Distaccamento volontario di Montanaro|45.24372|7.86146
Distaccamento volontario di Nole|45.25303|7.57521
Distaccamento volontario di Oulx|45.03783|6.82298
Distaccamento volontario di Riva presso Chieri|44.98762|7.87934
Distaccamento volontario di Rivalta|45.03498|7.52388
Distaccamento volontario di Rivarolo Canavese|45.32818|7.72366
Distaccamento volontario di Rivoli|45.06892|7.53332
Distaccamento volontario di San Maurizio Canavese|45.22259|7.62987
Distaccamento volontario di Sant'Antonino di Susa|45.11006|7.27569
Distaccamento volontario di Santena|44.94088|7.77746
Distaccamento volontario di Sestriere|44.96406|6.88133
Distaccamento volontario di Susa|45.14119|7.04538
Distaccamento volontario di Torre Pellice|44.81832|7.22054
Distaccamento volontario di Venaria Reale|45.11484|7.64844
Distaccamento volontario di Vinovo|44.95321|7.63945
Distaccamento volontario di Viù|45.23500|7.36848
Nucleo sommozzatori di Torino|45.08886|7.64950
Polo didattico Cinofilo di Volpiano|45.18824|7.77407
Presidio Traforo del Frejus|45.08513|6.71323
Reparto volo di Torino|45.20635|7.64559`,
  TP: `Sede centrale di Trapani|38.01189|12.57838
Distaccamento aeroportuale di Birgi|37.90337|12.49372
Distaccamento aeroportuale di Pantelleria|36.81371|11.97010
Distaccamento di Alcamo|37.97371|12.95222
Distaccamento di Castelvetrano|37.66398|12.78348
Distaccamento di Marsala|37.79379|12.44500
Distaccamento di Mazara del Vallo|37.65228|12.60575
Distaccamento di Pantelleria|36.81394|11.97127
Distaccamento portuale di Trapani|38.01369|12.51577
Distaccamento volontario di Salemi|37.82561|12.78695`,
  TR: `Sede centrale di Terni|42.57386|12.64437
Distaccamento di Amelia|42.55519|12.41842
Distaccamento di Orvieto|42.72015|12.13953
Polo didattico di Terni|42.57390|12.64545`,
  TS: `Sede centrale di Trieste|45.63653|13.77897
Corpo pompieri Volontari di Trieste|45.61915|13.82385
Direzione regionale Friuli-Venezia Giulia|45.64869|13.76864
Distaccamento di Muggia|45.59978|13.77773
Distaccamento di Opicina|45.68802|13.77298
Distaccamento portuale di Trieste|45.65699|13.76430
Distaccamento volontario di San Dorligo della Valle|45.61191|13.85548
Nucleo sommozzatori di Trieste|45.65688|13.76436`,
  TV: `Sede centrale di Treviso|45.67068|12.21595
Distaccamento aeroportuale di Treviso|45.65494|12.20700
Distaccamento di Castelfranco Veneto|45.67570|11.92137
Distaccamento di Conegliano|45.88715|12.31526
Distaccamento di Montebelluna|45.79947|12.03611
Distaccamento di Motta di Livenza|45.77417|12.61375
Distaccamento di Vittorio Veneto|45.98320|12.31525
Distaccamento volontario di Asolo|45.78180|11.92684
Distaccamento volontario di Gaiarine|45.87833|12.49425`,
  UD: `Sede Centrale di Udine|46.04686|13.21266
Distaccamento di Ampezzo|46.41752|12.79287
Distaccamento di Cercivento|46.52690|12.98769
Distaccamento di Cervignano del Friuli|45.83940|13.32759
Distaccamento di Cividale del Friuli|46.09999|13.43941
Distaccamento di Forni Avoltri|46.58863|12.77495
Distaccamento di Forni di Sopra|46.42000|12.58324
Distaccamento di Forni di Sotto|46.39335|12.67177
Distaccamento di Gemona del Friuli|46.29153|13.12857
Distaccamento di Latisana|45.77342|13.00390
Distaccamento di Lignano Sabbiadoro|45.68630|13.12133
Distaccamento di Malborghetto|46.50810|13.43476
Distaccamento di Paularo|46.52948|13.12164
Distaccamento di Rigolato|46.55385|12.85332
Distaccamento di San Daniele del Friuli|46.16665|13.00848
Distaccamento di Tarvisio|46.50702|13.55463
Distaccamento di Tolmezzo|46.41460|13.01660
Distaccamento di Ugovizza|46.51129|13.47225
Distaccamento volontario di Malborghetto Valbruna|46.49368|13.49273
Distaccamento volontario di Tarvisio|46.50969|13.52868
Vigili del fuoco -Distaccamento di Pontebba|46.50971|13.34425`,
  VA: `Sede centrale di Busto Arsizio|45.63746|8.82529
Sede centrale di Saronno|45.62436|9.01736
Sede centrale di Somma Lombardo|45.68168|8.72048
Sede centrale di Varese|45.83560|8.81954
Distaccamento aeroportuale di Malpensa (Vigili del Fuoco - Distaccamento Aeroportuale Malpensa)|45.62724|8.72814
Distaccamento aeroportuale di Malpensa (Vigili del Fuoco Distaccamento Aeroportuale Malpensa)|45.61954|8.71730
Distaccamento di Ispra|45.80965|8.62340
Distaccamento di Luino|45.99371|8.73336
Distaccamento volontario di Gallarate|45.64178|8.78478
Distaccamento volontario di Laveno|45.91753|8.61864
Distaccamento volontario di Porto Ceresio|45.90249|8.90324
Distaccamento volontario di Tradate|45.70937|8.90840
Reparto volo di Varese|45.61881|8.74246`,
  VB: `Sede centrale di Verbania|45.92713|8.55939
Distaccamento di Domodossola|46.12753|8.29343
Distaccamento volontario di Baceno|46.25904|8.31888
Distaccamento volontario di Cannobio|46.05987|8.68116
Distaccamento volontario di Gravellona Toce|45.92307|8.42983
Distaccamento volontario di Macugnaga|45.97149|7.95823
Distaccamento volontario di Omegna|45.88542|8.40686
Distaccamento volontario di Santa Maria Maggiore|46.13522|8.44956
Distaccamento volontario di Stresa|45.88193|8.53239
Distaccamento volontario di Varzo|46.20809|8.23898
Distaccamento volontario di Villadossola|46.06743|8.25920`,
  VC: `Sede centrale di Vercelli|45.31337|8.42244
Distaccamento di Livorno Ferraris|45.28414|8.07628
Distaccamento di Varallo|45.78525|8.27310
Distaccamento volontario di Alagna Valsesia|45.85340|7.93830
Distaccamento volontario di Cravagliana|45.84726|8.20111
Distaccamento volontario di Santhià|45.36633|8.17843
Distaccamento volontario di Trino|45.20211|8.30168
Polo didattico di Varallo|45.78584|8.27332
Polo didattico di Vercelli|45.31904|8.43589`,
  VE: `Sede centrale di Venezia|45.51653|12.24249
Distaccamento aeroportuale di Venezia|45.50821|12.34791
Distaccamento di Cavarzere|45.13706|12.08838
Distaccamento di Chioggia|45.21736|12.27417
Distaccamento di Jesolo|45.50907|12.63817
Distaccamento di Lido|45.38535|12.34783
Distaccamento di Marghera|45.47354|12.23975
Distaccamento di Mira|45.43543|12.13730
Distaccamento di Portogruaro|45.77874|12.84393
Distaccamento di San Donà di Piave|45.63162|12.58665
Distaccamento di Venezia|45.43519|12.32614
Distaccamento portuale di Venezia|45.43246|12.31112
Distaccamento volontario di Caorle|45.61164|12.88951
Distaccamento volontario di Mirano|45.49896|12.11649
Nucleo sommozzatori di Venezia|45.51682|12.24291
Reparto volo di Venezia|45.50882|12.34874`,
  VI: `Sede centrale di Vicenza|45.54651|11.51990
Distaccamento di Arzignano|45.51749|11.33713
Distaccamento di Asiago|45.88260|11.50919
Distaccamento di Bassano del Grappa|45.75800|11.74343
Distaccamento di Lonigo|45.38630|11.39273
Distaccamento di Schio|45.70359|11.37106
Distaccamento volontario di Recoaro Terme|45.70030|11.25058
Distaccamento volontario di Thiene|45.67226|11.49500
Nucleo sommozzatori di Vicenza|45.54666|11.52015`,
  VR: `Sede centrale di Verona|45.41155|10.99054
Distaccamento aeroportuale di Verona|45.40127|10.90328
Distaccamento di Bardolino|45.55331|10.71953
Distaccamento di Caldiero|45.41581|11.15489
Distaccamento di Legnago|45.18461|11.26735
Distaccamento volontario di Bovolone|45.25455|11.12340
Distaccamento volontario di Villafranca di Verona|45.36695|10.86149`,
  VT: `Sede centrale di Latera|42.63168|11.83514
Sede centrale di Viterbo|42.43852|12.09056
Distaccamento di Civita Castellana|42.30796|12.41634
Nucleo sommozzatori di Viterbo|42.41507|12.11401
Sede stagionale di Tarquinia|42.21178|11.70858`,
  VV: `Sede centrale di Vibo Valentia|38.67622|16.08991
Distaccamento di Ricadi|38.63606|15.85612
Distaccamento di Serra San Bruno|38.57750|16.32707
Distaccamento portuale di Vibo Valentia Marina|38.71821|16.12138
Distaccamento volontario di Filadelfia|38.77924|16.29000`,
};
// Quelle del Comando scelto, prima le sedi centrali.
export const sediDi = comando => provinceDi(comando).flatMap(s => (SEDI[s] || '').split('\n').filter(Boolean)).map(r => {
  const [nome, lat, lon] = r.split('|');
  return { nome, punto: `${lat}, ${lon}` };
});
