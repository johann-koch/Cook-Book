/*
 * Ingredient catalog (German): one name per product, where it is in the shop, and how a recipe amount becomes
 * a shopping amount. Recipes keep their cooking units (EL, Prise); only the shopping list converts.
 *
 * One line per product:  Name[; Mehrzahl] | buy-unit [options] | alias, alias
 * - buy-unit: what the shopping list counts in (unit code: g, ml, pc, can, pack, bunch, clove).
 * - options: 120g = weight of one piece / can / pack; tbsp=15 = one recipe unit in buy units;
 *   vorrat = usually at home (listed under "Vorrat prüfen"); teil = part of another product (Eigelb > Ei);
 *   dose=Name = product bought instead when a recipe counts it in cans;
 *   ohne = never on the shopping list (water);
 *   art=Gruppe,Gruppe = groups for the ingredient search ("Nudeln" finds Spaghetti and Fleckerl).
 * - aliases: other spellings that mean exactly this product (lower or upper case does not matter).
 * Lines starting with "## " start an aisle; aisles are listed in the order of a typical walk through the shop.
 */

export const AISLES = {
  produce: 'Obst & Gemüse',
  bread: 'Brot & Gebäck',
  dairy: 'Kühlregal',
  meat: 'Fleisch & Fisch',
  dry: 'Nudeln, Reis & Hülsenfrüchte',
  cans: 'Konserven & Gläser',
  world: 'Asia & Saucen',
  baking: 'Backen & Süßes',
  spices: 'Gewürze, Öl & Essig',
  frozen: 'Tiefkühl',
  drinks: 'Getränke',
  other: 'Sonstiges',
} as const;
export type Aisle = keyof typeof AISLES;

export const CATALOG_TEXT = `
## produce
Zwiebel; Zwiebeln | pc 100g | gelbe Zwiebel, Speisezwiebel
rote Zwiebel; rote Zwiebeln | pc 100g |
Frühlingszwiebel; Frühlingszwiebeln | pc 20g | Lauchzwiebel, Jungzwiebel
Schalotte; Schalotten | pc 30g |
Knoblauch | clove 5g pc=1 | Knoblauchzehe, Knoblauchzehen
Ingwer | g pc=30 |
Kartoffel; Kartoffeln | g pc=150 | Erdäpfel, Erdapfel
Süßkartoffel; Süßkartoffeln | g pc=300 |
Karotte; Karotten | pc 80g | Möhre, Möhren, Rüebli
Knollensellerie | g pc=500 | Sellerie
Staudensellerie | pc 40g | Stangensellerie, Stangen Staudensellerie
Lauch | pc 250g | Porree, Lauchstange
Tomate; Tomaten | g pc=100 dose=gehackte Tomaten | Paradeiser
Kirschtomate; Kirschtomaten | g pc=15 | Cherrytomaten, Cocktailtomaten
Paprika | pc 150g | Paprikaschote, bunte Paprika
rote Paprika | pc 150g |
grüne Paprika | pc 150g |
gelbe Paprika | pc 150g |
Zucchini | pc 250g | Zucchino
Aubergine; Auberginen | pc 300g | Melanzani
Salatgurke; Salatgurken | pc 400g | Gurke, Gurken
Kürbis | g | Hokkaido-Kürbis, Hokkaido, Butternut-Kürbis
Weißkraut | g | Weißkohl, Kraut
Rotkraut | g | Rotkohl, Blaukraut
Brokkoli | g pc=500 | Broccoli
Blumenkohl | g pc=800 | Karfiol
Spinat | g | Blattspinat, Babyspinat
Champignons | g art=Pilze | Champignon, Pilze, gemischte Pilze
Zuckerschoten | g |
grüne Bohnen | g | Fisolen
Mais | g dose=Dosenmais |
Avocado; Avocados | pc |
Salat | pc | Kopfsalat, Häuptelsalat, Blattsalat
Rucola | g | Rauke
Chili; Chilis | pc 10g | rote Chili, Chilischote, Peperoni, Pfefferoni
Zitrone; Zitronen | pc | Bio-Zitrone
Limette; Limetten | pc |
Apfel; Äpfel | pc 150g |
Banane; Bananen | pc 120g | sehr reife Bananen
Mango; Mangos | pc 400g | reife Mango
Beeren | g | gemischte Beeren
Petersilie | bunch tbsp=0.2 handful=0.5 | glatte Petersilie, krause Petersilie
Schnittlauch | bunch tbsp=0.2 |
Basilikum | bunch handful=0.5 leaf=0.05 tbsp=0.2 | frisches Basilikum
Koriander | bunch handful=0.5 tbsp=0.2 | Koriandergrün, frischer Koriander
Dill | bunch tbsp=0.2 |
Minze | bunch handful=0.5 leaf=0.05 |
Thai-Basilikum | bunch handful=0.5 |
Zitronengras | pc | Stangen Zitronengras, Zitronengrasstange
Kaffirlimettenblätter | leaf | Kaffirlimettenblatt, Limettenblätter
## bread
Semmel; Semmeln | pc 50g | Brötchen
Ciabatta | pc 300g slice=0.1 |
Landbrot | g slice=40 | Brot, Bauernbrot
Toastbrot | pack slice=0.05 |
Semmelbrösel | g tbsp=8 | Paniermehl, Weißbrotbrösel, Brösel
## dairy
Ei; Eier | pc 55g | Hühnerei, frische Eier, sehr frische Eier
Eigelb | pc teil=Ei | Dotter, Eidotter
Eiweiß | pc teil=Ei | Eiklar
Milch | ml tbsp=15 tsp=5 cup=250 | Vollmilch
Haferdrink | ml tbsp=15 | Hafermilch
Schlagsahne | ml tbsp=15 tsp=5 tub=200 | Sahne, Schlagobers, Obers
Sauerrahm | g tbsp=15 tub=250 | saure Sahne
Crème fraîche | g tbsp=15 tub=200 | Creme fraiche
Schmand | g tbsp=15 tub=200 |
Naturjoghurt | g tbsp=15 tub=500 | Joghurt, griechischer Joghurt
Butter | g tbsp=15 tsp=5 | Teebutter
Butterschmalz | g tbsp=12 tsp=4 |
Topfen | g tbsp=15 tub=250 | Quark, Magerquark
Mascarpone | g tub=250 |
Mozzarella | g pc=125 art=Käse |
Feta | g pc=200 art=Käse | Schafskäse
Parmesan | g tbsp=5 art=Käse | Parmigiano, Parmigiano Reggiano
Pecorino | g tbsp=5 art=Käse | Pecorino Romano
Bergkäse | g slice=25 art=Käse | Emmentaler, Gouda, Reibkäse
Kochschinken | g slice=25 art=Schweinefleisch | Schinken
Speck | g art=Schweinefleisch | durchwachsener Speck, Frühstücksspeck, Bauchspeck
Guanciale | g art=Schweinefleisch |
Frankfurter | pc art=Schweinefleisch | Frankfurter Würstel, Wiener Würstchen, Wiener, Würstel
Hefe | pack | frische Hefe, Germ, Trockenhefe
## meat
Hackfleisch | g art=Schweinefleisch,Rindfleisch | Hackfleisch gemischt, Faschiertes, gemischtes Hackfleisch
Rinderhack | g art=Rindfleisch | Rinderfaschiertes
Hähnchenbrust | g pc=180 art=Huhn | Hühnerbrust, Hühnerbrustfilet, Hähnchenbrustfilet
Hähnchenschenkel | g pc=250 art=Huhn | Hühnerkeulen
Schweinefilet | g art=Schweinefleisch | Schweinslungenbraten
Schweineschnitzel | pc 120g art=Schweinefleisch |
Kalbsschnitzel | pc 120g art=Kalbfleisch |
Rindfleisch | g art=Rindfleisch | Rindergulasch, Gulaschfleisch, Wadschinken
Beiried | pc 250g art=Rindfleisch | Rumpsteak, Entrecote
Lachsfilet; Lachsfilets | pc 150g art=Fisch | Lachs, Lachsfilets mit Haut
## dry
Spaghetti | g art=Nudeln |
Nudeln | g art=Nudeln | Pasta, Penne, Fusilli
Fleckerl | g art=Nudeln |
Suppennudeln | g art=Nudeln | kleine Suppennudeln, Fadennudeln
Reis | g art=Reis | Langkornreis, Basmatireis
Jasminreis | g art=Reis |
Risottoreis | g art=Reis | Arborio, Carnaroli
Haferflocken | g tbsp=8 | zarte Haferflocken, kernige Haferflocken
Weizengrieß | g tbsp=12 | Grieß
rote Linsen | g art=Hülsenfrüchte |
Tellerlinsen | g art=Hülsenfrüchte | braune Linsen, Linsen
Couscous | g |
## cans
Kichererbsen | can 240g art=Hülsenfrüchte | Kichererbsen (Dose)
weiße Bohnen | can 240g art=Hülsenfrüchte | weiße Bohnen (Dose), Cannellini-Bohnen
Kidneybohnen | can 240g art=Hülsenfrüchte |
gehackte Tomaten | can 400g | Dosentomaten, stückige Tomaten, passierte Tomaten, Tomaten aus der Dose, Pizzatomaten
Dosenmais | can 285g | Mais (Dose)
Tomatenmark | g tbsp=15 tsp=5 tub=70 | Tomatenpüree
Kokosmilch | ml can=400 tbsp=15 |
Gemüsebrühe | ml vorrat | Gemüsesuppe, Gemüsefond, Brühe
Rindsuppe | ml vorrat | Rinderbrühe, Rindsbrühe, Rinderfond
Hühnerbrühe | ml vorrat | Hühnersuppe, Geflügelbrühe, Hühnerfond
Kalamata-Oliven | g handful=40 | Oliven, schwarze Oliven
Kapern | g tbsp=10 |
Senf | g tsp=5 tbsp=15 | mittelscharfer Senf, Dijonsenf
Marillenmarmelade | g tbsp=20 | Aprikosenkonfitüre, Marillenkonfitüre
Apfelmus | g |
Honig | g tbsp=20 tsp=7 |
Ahornsirup | ml tbsp=15 tsp=5 |
Tahin | g tbsp=15 | Tahini, Sesampaste
Erdnussbutter | g tbsp=15 |
## world
Sojasoße | ml tbsp=15 tsp=5 | Sojasauce
Fischsoße | ml tbsp=15 tsp=5 | Fischsauce
rote Currypaste | g tbsp=15 tsp=5 | Currypaste
Mirin | ml tbsp=15 |
Sake | ml tbsp=15 |
Reisessig | ml tbsp=15 tsp=5 |
Sesamöl | ml tbsp=15 tsp=5 | geröstetes Sesamöl
Chiliöl | ml tbsp=15 tsp=5 |
Galgant | g |
## baking
Mehl | g tbsp=10 tsp=3 cup=125 | Weizenmehl, glattes Mehl, Weizenmehl (Type 405), Mehl (Type 405), Mehl Type 405
Zucker | g tbsp=12 tsp=4 pinch=0 | weißer Zucker, Kristallzucker
brauner Zucker | g tbsp=12 tsp=4 | Rohrzucker
Staubzucker | g tbsp=8 tsp=3 | Puderzucker
Vanillezucker | pack |
Vanilleextrakt | ml tsp=5 | Vanilleessenz
Backpulver | pack tsp=0.3 |
Natron | g tsp=5 |
Kakaopulver | g tbsp=8 tsp=3 | Kakao
Zartbitterschokolade | g | Schokolade, dunkle Schokolade
Löffelbiskuits | g |
Rosinen | g tbsp=10 |
Walnüsse | g | Walnusskerne
Mandeln | g | gemahlene Mandeln
Kürbiskerne | g tbsp=8 |
Sesam | g tbsp=8 tsp=3 | geröstete Sesamsaat, Sesamsaat
Chiasamen | g tbsp=10 |
## spices
Salz | g vorrat | Meersalz, Kochsalz
Pfeffer | g vorrat | schwarzer Pfeffer, Pfefferkörner
weißer Pfeffer | g vorrat |
Olivenöl | ml tbsp=15 tsp=5 vorrat | natives Olivenöl
neutrales Öl | ml tbsp=15 tsp=5 vorrat | Öl, Rapsöl, Sonnenblumenöl, Pflanzenöl, Speiseöl
Essig | ml tbsp=15 tsp=5 vorrat | Tafelessig
Weißweinessig | ml tbsp=15 tsp=5 vorrat |
Rotweinessig | ml tbsp=15 tsp=5 vorrat |
Apfelessig | ml tbsp=15 tsp=5 vorrat |
Balsamico | ml tbsp=15 tsp=5 vorrat | Aceto Balsamico
Paprikapulver | g vorrat | edelsüßes Paprikapulver, geräuchertes Paprikapulver
Kreuzkümmel | g vorrat | Cumin
Kreuzkümmelsamen | g vorrat |
Kümmel | g vorrat | ganzer Kümmel
Currypulver | g vorrat | Curry
Kurkuma | g vorrat |
Zimt | g vorrat | Zimtpulver
Muskatnuss | g vorrat | Muskat
Oregano | g vorrat | getrockneter Oregano
Thymian | g vorrat | getrockneter Thymian
Majoran | g vorrat |
Lorbeer | leaf vorrat | Lorbeerblatt, Lorbeerblätter
Kardamom | g vorrat |
Senfsamen | g vorrat |
Chiliflocken | g vorrat | Chili getrocknet
Wasser | ml ohne | Leitungswasser
Eiswasser | ml ohne |
Eiswürfel | pc ohne |
## frozen
TK-Erbsen | g | Erbsen, Tiefkühlerbsen
TK-Erbsen und Möhren | g | Erbsen und Karotten
TK-Beeren | g | Beeren (TK)
## drinks
Weißwein | ml tbsp=15 | trockener Weißwein
Rotwein | ml tbsp=15 |
Amaretto | ml tbsp=15 |
Marsala | ml tbsp=15 |
Espresso | ml | Kaffee
`;
