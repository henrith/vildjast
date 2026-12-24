// Real bottles. Clocks (1 to 12), prices and article numbers were read from each
// product page on systembolaget.se in December 2026. Taste words are our own
// short translations. Systembolaget shows no grip clock for white, rosé and
// sparkling wine, so g is 1 there, or 2 to 3 where the page mentions "strävhet".
// c = [sweetness, body, acidity, grip]
const W = (nr, name, maker, year, from, type, c, price, ml, alc, tags, note, se) => ({ nr, name, maker, year, from, type, c, price, ml, alc, tags, note, se: !!se });

export const WINES = [
  // Sweden
  W(3769001, 'Jöns', 'Hällåkra Vingård', 2021, 'Skåne', 'white', [1, 4, 10, 2], 253, 750, 10.5, ['greenapple', 'apricot', 'gooseberry', 'herbs'], 'Solaris picked early: light, very fresh, a slight grip.', 1),
  W(3105001, 'Anna', 'Hällåkra Vingård', 2024, 'Skåne', 'orange', [1, 6, 10, 3], 269, 750, 12, ['redapple', 'herbs', 'cloudberry', 'orange', 'hazelnut', 'apricot'], 'Cloudy, spicy Solaris with real grip.', 1),
  W(9130001, 'Kalles Kulle', 'Arilds Vingård', 2024, 'Skåne', 'white', [1, 6, 10, 1], 287, 750, 13.5, ['redapple', 'pear', 'whiteflower', 'honey', 'herbs', 'lemon'], 'Riper Solaris from the Kullen peninsula.', 1),
  W(9250201, 'Lyckeri', 'Kullabergs Vingård', 2025, 'Skåne', 'white', [1, 6, 9, 1], 262, 750, 12, ['greenapple', 'pear', 'gooseberry', 'whiteflower', 'whitepepper', 'oak'], 'Mostly Souvignier Gris, with Solaris and 4 % Muscaris.', 1),
  W(9113701, 'Immelen', 'Kullabergs Vingård', 2023, 'Skåne', 'white', [1, 7, 10, 1], 550, 750, 13.5, ['redapple', 'butter', 'mango', 'orange', 'plum', 'oak'], 'The big one: oak, butter, and still acidity 10.', 1),
  W(9390801, 'Askesäng', 'Kullabergs Vingård', 2024, 'Skåne', 'white', [1, 6, 10, 1], 399, 750, 14.5, ['pear', 'greenapple', 'blackleaf', 'gooseberry', 'butter', 'vanilla'], 'Three resistant grapes in oak.', 1),
  W(3027201, 'Soläng', 'Ljungbyholms Vingård', 2025, 'Skåne', 'white', [1, 6, 10, 1], 369, 750, 15, ['redapple', 'almond', 'plum', 'elderflower', 'oak'], 'Fifteen per cent alcohol, in Sweden.', 1),
  W(3470802, 'Åhus Solaris', 'Åhus Vingård', 2023, 'Skåne', 'white', [1, 4, 11, 1], 187, 500, 12, ['gooseberry', 'herbs', 'greenapple', 'lemon'], 'One of the sharpest acidity clocks on the shelf.', 1),
  W(3229002, 'Fulltofta Solaris', 'Bryggeri 1766', 2024, 'Skåne', 'white', [1, 4, 11, 1], 218, 500, 14, ['whitecurrant', 'herbs', 'greenapple', 'gooseberry', 'lemon'], 'Strong and still razor fresh.', 1),
  W(3138902, 'Solvik', 'Kullabergs Vingård', 2023, 'Skåne', 'sweet', [8, 8, 9, 1], 251, 375, 12.5, ['apricot', 'plum', 'honey', 'elderflower', 'lychee', 'vanilla'], 'Late-picked Solaris, 106 grams of sugar per litre.', 1),
  W(3413502, 'Nordic Light', 'Vingården i Klagshamn', null, 'Skåne', 'sweet', [8, 7, 9, 1], 259, 500, 12.5, ['apricot', 'redapple', 'hazelnut', 'pineapple', 'lemon'], 'Sweet, developed, nutty.', 1),
  W(3528001, 'Grand Prix +15°C', 'Skepparps Vingård', 2025, 'Skåne', 'red', [1, 4, 9, 3], 242, 750, 11.8, ['raspberry', 'redcurrant', 'herbs', 'lingon', 'pomegranate'], 'Rondo and Cabernet Cortis, light, served cool.', 1),
  W(3411201, 'Grytskär', 'Ljungbyholms Vingård', 2025, 'Skåne', 'red', [1, 6, 10, 6], 359, 750, 13, ['blueberry', 'cherry', 'violet', 'sloe', 'raspberry', 'vanilla'], 'As serious as Swedish red gets on this shelf.', 1),
  W(3157401, 'Grand Prix Rosé', 'Skepparps Vingård', 2025, 'Skåne', 'rose', [1, 4, 10, 1], 200, 750, 12, ['pomegranate', 'redcurrant', 'herbs', 'bloodorange'], 'Pink, crisp, currants.', 1),
  W(9044501, 'Josefinelust Brut Zero', 'Kullabergs Vingård', 2022, 'Skåne', 'sparkling', [1, 5, 10, 1], 399, 750, 13, ['peach', 'biscuit', 'strawberry', 'bloodorange', 'almond'], 'Pinot Nova, Regent and Rondo, second ferment in bottle.', 1),
  // Whites
  W(533801, 'Sancerre', 'Domaine de la Villaudière', 2025, 'Loire, France', 'white', [1, 4, 10, 1], 249, 750, 13.5, ['greenapple', 'wetstone', 'blackleaf', 'pear', 'gooseberry', 'lemon'], 'Sauvignon Blanc\'s home ground.'),
  W(556501, 'Chablis Sainte Claire', 'J M Brocard', 2025, 'Burgundy, France', 'white', [1, 5, 10, 1], 195, 750, 12.5, ['greenapple', 'pear', 'wetstone', 'butter', 'lemon', 'herbs'], 'Chardonnay from a cold place.'),
  W(7992501, 'Chablis', 'Domaine Laroche', 2025, 'Burgundy, France', 'white', [1, 4, 10, 1], 190, 750, 12, ['greenapple', 'herbs', 'pear', 'wetstone', 'lemon'], 'Lighter, straighter Chablis.'),
  W(9292301, 'Albariño', 'Altos de Torona', 2025, 'Galicia, Spain', 'white', [1, 5, 10, 1], 179, 750, 12.5, ['pear', 'greenapple', 'wetstone', 'peach', 'herbs', 'lime'], 'Atlantic white, made for shellfish.'),
  W(2225701, 'Riesling Réserve', 'Gustave Lorentz', 2025, 'Alsace, France', 'white', [1, 4, 10, 1], 125, 750, 12.5, ['pear', 'whiteflower', 'greenapple', 'peach', 'lemon'], 'Dry Riesling.'),
  W(721801, 'Dr L Riesling', 'Dr Loosen', 2025, 'Mosel, Germany', 'white', [5, 4, 10, 1], 115, 750, 10.5, ['pear', 'greenapple', 'melon', 'peach', 'lime'], '20 grams of sugar, held up by acidity 10.'),
  W(513501, 'Riesling Kabinett', 'Moselland', 2025, 'Mosel, Germany', 'white', [5, 4, 10, 1], 87, 750, 8, ['pear', 'melon', 'whiteflower', 'lemon'], 'Only 8 % alcohol. The rest of the sugar stayed.'),
  W(420001, 'Grüner Veltliner', 'Weingut Leth', 2025, 'Austria', 'white', [1, 5, 9, 1], 99, 750, 12.5, ['pear', 'melon', 'herbs', 'whitepepper', 'lime'], 'The white pepper one.'),
  W(289901, 'Pinot Gris Premium', 'Bestheim', 2025, 'Alsace, France', 'white', [2, 6, 8, 1], 119, 750, 13.5, ['pear', 'melon', 'peach', 'orange'], 'Rounder, softer, acidity 8.'),
  W(524401, 'Gewurztraminer Réserve', 'Gustave Lorentz', 2025, 'Alsace, France', 'white', [3, 5, 8, 1], 129, 750, 14, ['apricot', 'pear', 'rose', 'honey', 'lychee'], 'Roses and lychee.'),
  W(7928001, 'Bread & Butter Chardonnay', 'Bread & Butter', 2024, 'California, USA', 'white', [1, 7, 8, 1], 169, 750, 13.5, ['redapple', 'butter', 'pineapple', 'vanilla', 'oak', 'orange'], 'Toasty oak and butter, as promised.'),
  // Orange
  W(240801, 'Nanit Orange', 'Hammeken Cellars', 2025, 'Spain', 'orange', [1, 6, 9, 2], 99, 750, 13.5, ['apricot', 'melon', 'honey', 'cloudberry', 'whitepepper', 'orange'], 'Ten days on the skins.'),
  W(2014701, 'Orange Wine', 'Ciceron', 2025, 'France', 'orange', [1, 6, 9, 2], 119, 750, 12, ['pear', 'rose', 'apricot', 'elderflower', 'almond', 'cloudberry', 'orange'], 'Floral, spicy, a little grip.'),
  W(7110501, 'Orangegutang', 'Weingut Leth', 2023, 'Austria', 'orange', [1, 5, 9, 2], 139, 750, 13, ['melon', 'whitepepper', 'apricot', 'pear', 'orange'], 'An orange wine with a pun.'),
  // Rosé and sparkling
  W(7412501, 'Côtes de Provence Rosé', 'Chavin', 2025, 'Provence, France', 'rose', [1, 4, 10, 1], 139, 750, 12.5, ['strawberry', 'herbs', 'raspberry', 'rhubarb', 'bloodorange'], 'The pale pink benchmark.'),
  W(9270801, 'Pét-Nat País', 'Pino Román', 2025, 'Chile', 'petnat', [1, 5, 9, 2], 199, 750, 12.5, ['strawberry', 'hay', 'redapple', 'bloodorange', 'bread'], 'Bottled before it finished fermenting.'),
  W(9203701, 'Tubarão Pet Nat', 'Tubarão', 2025, 'Portugal', 'petnat', [1, 6, 10, 2], 239, 750, 11, ['redapple', 'strawberry', 'whiteflower', 'bread', 'bloodorange'], 'Pink, cloudy, a little grip.'),
  W(9601801, 'Classic Cuvee', 'Nyetimber', null, 'England', 'sparkling', [1, 5, 10, 1], 529, 750, 12, ['bread', 'redapple', 'almond', 'orange', 'honey'], 'What a cool climate can do with bubbles.'),
  W(9318401, 'Grande Réserve Brut', 'Gosset', null, 'Champagne, France', 'sparkling', [1, 6, 10, 1], 499, 750, 12, ['redapple', 'almond', 'chalk', 'bread', 'orange', 'honey'], 'Champagne.'),
  W(790401, 'Brut Nature Reserva', 'Privat', 2024, 'Cava, Spain', 'sparkling', [1, 4, 10, 1], 139, 750, 11.5, ['greenapple', 'gooseberry', 'biscuit', 'pear', 'smoke', 'lemon'], 'Bone-dry Cava.'),
  // Along the road
  W(9310801, 'Oragech', 'Milan Nestarec', 2024, 'Moravia, Czech Republic', 'orange', [1, 5, 9, 3], 220, 750, 12, ['apricot', 'honey', 'rose', 'oak'], 'Four white grapes, three days on the skins, acacia casks.'),
  W(205601, 'Grüner Veltliner Vom Loess', 'Weingut Müller', 2025, 'Kremstal, Austria', 'white', [1, 5, 9, 1], 139, 750, 12.5, ['pear', 'peach', 'herbs', 'whitepepper', 'lime'], 'The same grape as Veltlínské zelené, a few hills away.'),
  W(9364101, 'Merlot Brda', 'Marjan Simčič', 2020, 'Goriška Brda, Slovenia', 'red', [1, 9, 9, 9], 379, 750, 14, ['blackcurrant', 'cocoa', 'plum'], 'What the same marl gives a red grape.'),
  W(2230001, 'Ebbio Langhe Nebbiolo', 'Fontanafredda', 2025, 'Piemonte, Italy', 'red', [1, 7, 9, 10], 149, 750, 13.5, ['cherry', 'bloodorange', 'herbs', 'oak'], 'Young Nebbiolo: pale colour, enormous grip.'),
  W(275401, 'Barbera d\'Asti', 'Terre', 2024, 'Piemonte, Italy', 'red', [1, 8, 10, 7], 119, 750, 13.5, ['cherry', 'blueberry', 'oak'], 'Dark fruit and high acidity.'),
  W(9220101, 'Dolcetto d\'Alba La Costa', 'Piero Benevelli', 2024, 'Piemonte, Italy', 'red', [1, 6, 10, 6], 159, 750, 12.5, ['blackberry', 'cherry', 'herbs', 'clove', 'orange'], 'The Tuesday red of the Langhe.'),
  W(60161001, 'Roero Arneis Villata', 'Vite Colte', 2025, 'Piemonte, Italy', 'white', [1, 5, 9, 1], 149, 750, 13, ['pear', 'melon', 'gooseberry', 'lime', 'wetstone'], 'The rascal, on its best behaviour.'),
  W(9270601, 'Derthona', 'La Colombera', 2024, 'Piemonte, Italy', 'white', [1, 5, 10, 1], 199, 750, 13.5, ['pear', 'lemon', 'smoke', 'herbs', 'peach'], 'Timorasso from the Tortona hills.'),
  W(787301, 'Castiôn Moscato d\'Asti', 'San Martino di Soave Ernesto', 2025, 'Piemonte, Italy', 'sparkling', [10, 4, 8, 1], 119, 750, 5.5, ['lychee', 'pear', 'honey', 'lime'], 'Stopped early, so the sugar stays: 5.5 per cent.'),
  W(9202401, 'Panoramic Imperial Brut', 'Llopart', 2021, 'Penedès, Spain', 'sparkling', [1, 6, 10, 1], 289, 750, 11.5, ['redapple', 'wetstone', 'hazelnut', 'bread', 'honey'], 'Corpinnat: organic, hand-picked, long on its yeast.'),
  W(747001, 'A Pèl Brut Nature Reserva', 'Loxarel', 2023, 'Penedès, Spain', 'sparkling', [1, 6, 10, 1], 145, 750, 12.5, ['redapple', 'bread', 'gooseberry', 'hazelnut', 'lime'], 'No sugar added at the end.'),
  W(204101, 'OT Xarel·lo', 'Vins el Cep', 2024, 'Penedès, Spain', 'white', [1, 5, 10, 1], 99, 750, 12.5, ['greenapple', 'pear', 'melon', 'peach'], 'The backbone of Catalan bubbles, on its own.'),
  W(7021701, 'Les Sorts Selecció', 'Celler el Masroig', 2023, 'Montsant, Spain', 'red', [1, 9, 9, 9], 119, 750, 14, ['cherry', 'oak', 'plum', 'cocoa', 'pepper'], 'Carinyena and Garnatxa country.'),
  W(60147501, 'Pissarres', 'Costers del Priorat', 2023, 'Priorat, Spain', 'red', [1, 8, 10, 8], 149, 750, 14.5, ['raspberry', 'cherry', 'herbs', 'violet', 'oak'], 'Black slate in a bottle.'),
  W(1228401, 'Riesling Organic Réserve', 'Jean Biecher', 2025, 'Alsace, France', 'white', [1, 4, 10, 1], 119, 750, 12, ['greenapple', 'melon', 'herbs', 'pineapple'], 'Light, dry and quick.'),
  W(524401, 'Gewurztraminer Réserve', 'Gustave Lorentz', 2025, 'Alsace, France', 'white', [3, 5, 8, 1], 129, 750, 14, ['rose', 'lychee', 'apricot', 'honey'], 'Roses, and a little sugar left in it.'),
  W(5520601, 'Petite Orange Pinot Gris', 'Iconic Wines', 2025, 'Alsace, France', 'orange', [2, 5, 9, 3], 125, 750, 12.5, ['apricot', 'cloudberry', 'whitepepper'], 'Pink-skinned Pinot Gris, left on those skins.'),
  W(773701, 'Crémant d\'Alsace Carte Noir Brut', 'Charles Wantz', 2024, 'Alsace, France', 'sparkling', [1, 5, 10, 1], 139, 750, 12, ['greenapple', 'pear', 'bread', 'lemon'], 'The second ferment happens in the bottle.'),
  W(9310002, 'Pinot Gris Sélection de Grains Nobles', 'Domaine Fernand Engel', 2015, 'Alsace, France', 'sweet', [10, 8, 10, 1], 249, 500, 12, ['apricot', 'hazelnut', 'orange', 'honey'], 'Berry by berry, noble rot only.'),
  // Reds
  W(9348401, 'Morgon', 'Marcel Lapierre', 2025, 'Beaujolais, France', 'red', [1, 5, 10, 5], 329, 750, 13, ['raspberry', 'strawberry', 'violet', 'blueberry', 'herbs'], 'Gamay from one of the families that started natural wine.'),
  W(7861401, 'Bourgogne Les Ursulines', 'J-C Boisset', 2024, 'Burgundy, France', 'red', [1, 5, 10, 5], 199, 750, 12.5, ['raspberry', 'lingon', 'nutmeg', 'strawberry', 'herbs', 'bloodorange'], 'Pinot Noir, village style.'),
  W(7152901, 'Chinon Cuisine de ma Mère', 'Domaine Grosbois', 2024, 'Loire, France', 'red', [1, 6, 10, 6], 149, 750, 12, ['blackcurrant', 'herbs', 'blueberry', 'raspberry'], 'Cabernet Franc, cool and leafy.'),
  W(7656001, 'Barolo', 'Giacosa Fratelli', 2022, 'Piedmont, Italy', 'red', [1, 8, 10, 10], 219, 750, 14.5, ['cherry', 'orange', 'clove', 'rose', 'tea'], 'Pale colour, enormous grip.'),
  W(1234301, 'Amarone A', 'Alpha Zeta', 2023, 'Veneto, Italy', 'red', [1, 10, 9, 9], 229, 750, 15, ['cherry', 'raisin', 'cocoa', 'hazelnut', 'strawberry', 'vanilla'], 'Made from dried grapes. Body 10.'),
  W(536404, 'Riesling Beerenauslese', 'Dr Loosen', 2018, 'Mosel, Germany', 'sweet', [10, 7, 10, 1], 159, 187, 7.5, ['honey', 'apricot', 'pear', 'whiteflower', 'lemon'], 'Noble rot. Sweetness 10 against acidity 10.'),
];
export const urlOf = w => `https://www.systembolaget.se/produkt/vin/${w.nr}/`;
export const TYPES = { white: 'White', orange: 'Orange', rose: 'Rosé', red: 'Red', sparkling: 'Sparkling', petnat: 'Pét-nat', sweet: 'Sweet' };
export const CLOCKS = ['Sweetness', 'Body', 'Acidity', 'Grip'];
export const CLOCKS_SV = ['Sötma', 'Fyllighet', 'Fruktsyra', 'Strävhet'];
