// Hand-picked classic films hosted by the Internet Archive.
// `tt` is the IMDb id (artwork), `item` the Archive.org item and `files`
// its MP4 files with their height, best first. Each one answered a range request.
export interface Classic {
  tt: string;
  name: string;
  year: number;
  min: number;
  genres: string[];
  desc: string;
  item: string;
  files: [string, number][];
}

export const CLASSICS: Classic[] = [
  {
    tt: "tt0056923", name: "Charada", year: 1963, min: 113, genres: ["Suspense", "Romance"],
    desc: "Tras la muerte de su marido, una mujer descubre en París que varios hombres buscan una fortuna que ella no sabía que tenía. Con Audrey Hepburn y Cary Grant.",
    item: "charade-1963-cary-grant-audrey-hepburn-walter-matthau-1080p-reup", files: [["Charade (1963) [720p Blu-Ray Rip].ia.mp4", 720]],
  },
  {
    tt: "tt0051744", name: "La mansión de la colina embrujada", year: 1959, min: 75, genres: ["Terror"],
    desc: "Un millonario ofrece diez mil dólares a cada invitado que aguante una noche en su casa encantada. Con Vincent Price.",
    item: "house_on_haunted_hill_1959-fhd", files: [["house_on_haunted_hill_1959.mp4", 1080]],
  },
  {
    tt: "tt0017925", name: "El maquinista de La General", year: 1926, min: 79, genres: ["Comedia", "Cine mudo"],
    desc: "Un maquinista cruza las líneas enemigas para recuperar su locomotora y a la mujer que quiere. La obra maestra de Buster Keaton.",
    item: "TheGeneral1926", files: [["The_General_1926_720p.mp4", 720]],
  },
  {
    tt: "tt0032599", name: "Luna nueva", year: 1940, min: 92, genres: ["Comedia", "Romance"],
    desc: "El director de un periódico hace de todo para que su mejor reportera, y exmujer, no deje el oficio ni se case con otro. Con Cary Grant y Rosalind Russell.",
    item: "his_girl_friday", files: [["his_girl_friday.mp4", 480]],
  },
  {
    tt: "tt0013442", name: "Nosferatu", year: 1922, min: 94, genres: ["Terror", "Cine mudo"],
    desc: "Un joven viaja a los Cárpatos para cerrar una venta con el conde Orlok, que resulta ser un vampiro. La primera gran película de vampiros.",
    item: "Nosferatu1922HD", files: [["Nosferatu (1922) HD.mp4", 720]],
  },
  {
    tt: "tt0016220", name: "El fantasma de la ópera", year: 1925, min: 107, genres: ["Terror", "Cine mudo"],
    desc: "Un músico desfigurado vive bajo la Ópera de París, obsesionado con una joven cantante. Con Lon Chaney.",
    item: "ThePhantomOfTheOpera_201612", files: [["The Phantom of the Opera.mp4", 480]],
  },
  {
    tt: "tt0063350", name: "La noche de los muertos vivientes", year: 1968, min: 96, genres: ["Terror"],
    desc: "Siete desconocidos se encierran en una granja mientras los muertos se levantan. La película de George A. Romero que inventó el cine de zombis.",
    item: "Night.Of.The.Living.Dead_1080p", files: [["NightOfTheLivingDead_PS3.mp4", 1080], ["NightOfTheLivingDead_1080p.mp4", 480]],
  },
  {
    tt: "tt0058700", name: "El último hombre sobre la Tierra", year: 1964, min: 87, genres: ["Terror", "Ciencia ficción"],
    desc: "El único superviviente de una plaga se defiende cada noche de los infectados. Con Vincent Price.",
    item: "the-last-man-on-earth-1964_20251031", files: [["The Last Man on Earth - 1964/The Last Man on Earth - 1964.ia.mp4", 824]],
  },
  {
    tt: "tt0010323", name: "El gabinete del doctor Caligari", year: 1920, min: 74, genres: ["Terror", "Cine mudo"],
    desc: "Un hipnotizador de feria utiliza a un sonámbulo para cometer crímenes. La cumbre del expresionismo alemán.",
    item: "TheCabinetOfDr.Caligari1920FULLMOVIE", files: [["The Cabinet of Dr. Caligari (1920) FULL MOVIE.mp4", 480]],
  },
  {
    tt: "tt0037638", name: "Detour (El desvío)", year: 1945, min: 68, genres: ["Cine negro"],
    desc: "Un pianista cruza el país haciendo autostop y una mala decisión en la carretera le arruina la vida.",
    item: "Detour", files: [["Detour.mp4", 480]],
  },
  {
    tt: "tt0038991", name: "El extraño", year: 1946, min: 95, genres: ["Cine negro", "Suspense"],
    desc: "Un investigador sigue el rastro de un criminal nazi que se esconde como profesor en un pueblo tranquilo. Dirigida por Orson Welles.",
    item: "TheStranger720p", files: [["TheStranger720p.mp4", 480]],
  },
  {
    tt: "tt0052077", name: "Plan 9 del espacio exterior", year: 1959, min: 79, genres: ["Ciencia ficción"],
    desc: "Unos extraterrestres resucitan a los muertos para detener a la humanidad. La película de culto de Ed Wood.",
    item: "plan-9-from-outer-space_202009", files: [["Plan 9 from Outer Space.mp4", 720]],
  },
  {
    tt: "tt0039152", name: "El ángel y el pistolero", year: 1947, min: 100, genres: ["Oeste", "Romance"],
    desc: "Un pistolero herido se recupera en casa de una familia cuáquera y debe elegir entre la venganza y una vida en paz. Con John Wayne.",
    item: "angel-and-the-badman-1947-by-james-edward-grant", files: [["Angel.And.The.Badman.1947.1080p.BluRay.x264-[YTS.AM].mp4", 1072]],
  },
  {
    tt: "tt0028010", name: "Al servicio de las damas", year: 1936, min: 95, genres: ["Comedia", "Romance"],
    desc: "Una joven de la alta sociedad contrata como mayordomo a un vagabundo que resulta tener más clase que toda la familia.",
    item: "MyManGodfrey1936", files: [["MyManGodfrey1936.mp4", 480]],
  },
  {
    tt: "tt0033891", name: "Juan Nadie", year: 1941, min: 123, genres: ["Drama", "Comedia"],
    desc: "Una periodista se inventa a un hombre desesperado y un vagabundo acepta hacerse pasar por él. Dirigida por Frank Capra, con Gary Cooper.",
    item: "meet-john-doe-1941", files: [["Meet John Doe (1941).mp4", 1080]],
  },
  {
    tt: "tt0038057", name: "Perversidad", year: 1945, min: 102, genres: ["Cine negro"],
    desc: "Un cajero aficionado a la pintura se enamora de una mujer que solo quiere su dinero. Dirigida por Fritz Lang.",
    item: "scarlet-street-1945_202511", files: [["Scarlet Street (1945)/mp4/Scarlet Street - 1945.ia.mp4", 720]],
  },
  {
    tt: "tt0045877", name: "El autoestopista", year: 1953, min: 71, genres: ["Cine negro", "Suspense"],
    desc: "Dos amigos que van de pesca recogen a un autoestopista que resulta ser un asesino. Dirigida por Ida Lupino.",
    item: "the-hitch-hiker-1953_202307", files: [["The Hitch-Hiker (1953).mp4", 720]],
  },
  {
    tt: "tt0047542", name: "De repente", year: 1954, min: 76, genres: ["Suspense"],
    desc: "Un asesino a sueldo toma como rehén a una familia para disparar al presidente desde su ventana. Con Frank Sinatra.",
    item: "suddenly", files: [["suddenly.mp4", 480]],
  },
  {
    tt: "tt0056983", name: "Dementia 13", year: 1963, min: 75, genres: ["Terror"],
    desc: "Una viuda visita el castillo de la familia de su marido, donde alguien mata con un hacha. La primera película de Francis Ford Coppola.",
    item: "dementia-13-1963_202312", files: [["Dementia 13 (1963).mp4", 480]],
  },
  {
    tt: "tt0043983", name: "Bodas reales", year: 1951, min: 92, genres: ["Musical", "Comedia"],
    desc: "Dos hermanos bailarines viajan a Londres para actuar durante una boda real y los dos se enamoran. Con Fred Astaire.",
    item: "royal_wedding", files: [["royal_wedding.mp4", 480]],
  },
  {
    tt: "tt0046414", name: "La burla del diablo", year: 1953, min: 89, genres: ["Aventura", "Comedia"],
    desc: "Un grupo de timadores espera en Italia un barco hacia África para hacerse con unas minas de uranio. Con Humphrey Bogart.",
    item: "beat-the-devil-1953-action-adventure-comedy-full-length-film", files: [["Beat the Devil (1953) Action, Adventure, Comedy Full Length Film.ia.mp4", 1080]],
  },
  {
    tt: "tt0041509", name: "El inspector general", year: 1949, min: 102, genres: ["Musical", "Comedia"],
    desc: "Un vendedor ambulante es confundido con un inspector del emperador en un pueblo lleno de corruptos. Con Danny Kaye.",
    item: "the_inspector_general", files: [["the_inspector_general.mp4", 480]],
  },
  {
    tt: "tt0029322", name: "La reina de Nueva York", year: 1937, min: 74, genres: ["Comedia", "Romance"],
    desc: "Una joven finge que va a morir para que un periódico le pague unos días de lujo en Nueva York. Con Carole Lombard.",
    item: "nothing-sacred-1937_202405", files: [["Nothing Sacred 1937.mp4", 1080]],
  },
  {
    tt: "tt0029606", name: "Ha nacido una estrella", year: 1937, min: 111, genres: ["Drama", "Romance"],
    desc: "Una joven llega a Hollywood con ganas de triunfar y se casa con un actor cuya carrera se apaga. Con Janet Gaynor.",
    item: "AStarIsBorn1937FullHDMovie", files: [["AStarIsBorn(1937)FullHDMovie.mp4", 720], ["A Star Is Born (1937) Full HD Movie.mp4", 480]],
  },
  {
    tt: "tt0015324", name: "El moderno Sherlock Holmes", year: 1924, min: 45, genres: ["Comedia", "Cine mudo"],
    desc: "Un proyeccionista sueña que entra en la película y se convierte en el mejor detective del mundo. Con Buster Keaton.",
    item: "sherlockjr1924_201909", files: [["Sherlock Jr. - Buster Keaton (1924) HD [720p].mp4", 720]],
  },
  {
    tt: "tt0013257", name: "La brujería a través de los tiempos", year: 1922, min: 105, genres: ["Terror", "Cine mudo"],
    desc: "Mezcla de documental y ficción sobre la brujería y las supersticiones de la Edad Media.",
    item: "Hxan1922720p", files: [["Häxan (1922) 720p.mp4", 720]],
  },
  {
    tt: "tt0000417", name: "Viaje a la Luna", year: 1902, min: 16, genres: ["Ciencia ficción", "Cine mudo"],
    desc: "Un grupo de astrónomos viaja a la Luna dentro de una bala de cañón. El corto de Georges Méliès que abrió la ciencia ficción.",
    item: "ATripToTheMoon1902", files: [["A Trip to the Moon (1902).mp4", 720]],
  },
  {
    tt: "tt0015648", name: "El acorazado Potemkin", year: 1925, min: 71, genres: ["Drama", "Cine mudo"],
    desc: "La tripulación de un acorazado ruso se amotina en 1905 y el pueblo de Odesa se une a ella. Dirigida por Serguéi Eisenstein.",
    item: "BattleshipPotemkin1925HD", files: [["Battleship_Potemkin_1925_HD.mp4", 720]],
  },
  {
    tt: "tt0014429", name: "El hombre mosca", year: 1923, min: 74, genres: ["Comedia", "Cine mudo"],
    desc: "Un dependiente escala un rascacielos para conseguir dinero y casarse. La escena del reloj es historia del cine. Con Harold Lloyd.",
    item: "safety-last-1923", files: [["safety last 1923.mp4", 1080]],
  },
  {
    tt: "tt0054033", name: "La pequeña tienda de los horrores", year: 1960, min: 73, genres: ["Comedia", "Terror"],
    desc: "El ayudante de una floristería cuida una planta que solo se alimenta de sangre. Dirigida por Roger Corman.",
    item: "Little_ShopOf_Horrors.avi", files: [["The_Little_Shop_of_Horrors.mp4", 480]],
  },
  {
    tt: "tt0016039", name: "El mundo perdido", year: 1925, min: 93, genres: ["Aventura", "Cine mudo"],
    desc: "Una expedición encuentra dinosaurios vivos en una meseta de Sudamérica. Basada en la novela de Arthur Conan Doyle.",
    item: "TheLostWorld1925FantasyAdventureFullFilmHighQuality", files: [["The Lost World _ 1925, fantasy adventure, full film, high quality.mp4", 480]],
  },
  {
    tt: "tt0014142", name: "El jorobado de Notre Dame", year: 1923, min: 100, genres: ["Drama", "Cine mudo"],
    desc: "Quasimodo, el campanero de la catedral, protege a la gitana Esmeralda. Con Lon Chaney.",
    item: "the-hunchback-of-notre-dame-1923", files: [["The Hunchback of Notre Dame (1923).mp4", 256]],
  },
  {
    tt: "tt0052602", name: "El murciélago", year: 1959, min: 80, genres: ["Terror", "Suspense"],
    desc: "Una escritora de misterio alquila una mansión donde un asesino enmascarado busca un botín escondido. Con Vincent Price.",
    item: "The_Bat.mpeg", files: [["The_Bat.mp4", 480]],
  },
  {
    tt: "tt0023694", name: "La legión de los hombres sin alma", year: 1932, min: 65, genres: ["Terror"],
    desc: "En Haití, un hechicero convierte a una recién casada en zombi. Con Bela Lugosi.",
    item: "white_zombie", files: [["white_zombie.mp4", 480]],
  },
  {
    tt: "tt0034928", name: "El libro de la selva", year: 1942, min: 105, genres: ["Aventura", "Familiar"],
    desc: "Mowgli, criado por lobos, vuelve a la aldea y descubre que los hombres codician un tesoro perdido en la jungla. Con Sabu.",
    item: "JungleBook", files: [["Jungle_Book.mp4", 480]],
  },
  {
    tt: "tt0047162", name: "La última vez que vi París", year: 1954, min: 116, genres: ["Drama", "Romance"],
    desc: "Un escritor vuelve a París y recuerda el gran amor que vivió allí al acabar la guerra. Con Elizabeth Taylor.",
    item: "the-last-time-i-saw-paris-1954-elizabeth-taylor-drama-romance-full", files: [["Y2Mate.is - The Last Time I Saw Paris (1954) Elizabeth Taylor  Drama, Romance  Full Length Movie-7GGqFReLGXI-1080p-1654715077741.mp4", 1080]],
  },
  {
    tt: "tt0041503", name: "Impacto", year: 1949, min: 110, genres: ["Cine negro"],
    desc: "Un empresario sobrevive al plan de su mujer para matarlo y empieza de cero en un pueblo mientras ella es juzgada.",
    item: "impact", files: [["impact.mp4", 480]],
  },
  {
    tt: "tt0047878", name: "Agente especial", year: 1955, min: 84, genres: ["Cine negro"],
    desc: "Un policía obsesionado con un jefe mafioso intenta derribarlo a través de la mujer que lo acompaña.",
    item: "TheBigComboCornellWilde1955BOO", files: [["TheBigComboCornellWilde1955BOO.mp4", 480]],
  },
  {
    tt: "tt0014341", name: "La ley de la hospitalidad", year: 1923, min: 75, genres: ["Comedia", "Cine mudo"],
    desc: "Un joven se enamora de la hija de la familia enemiga, que no puede matarlo mientras sea su invitado. Con Buster Keaton.",
    item: "our-hospitality-keaton-and-blystone-1923-high-quality-1080p-db-1-iz-urnfr-m", files: [["Our_Hospitality_Keaton_and_Blystone_1923_High_Quality_1080p-db1IzURNfrM.mp4", 1080]],
  },
  {
    tt: "tt0015163", name: "El navegante", year: 1924, min: 60, genres: ["Comedia", "Cine mudo"],
    desc: "Dos jóvenes ricos que no saben hacer nada quedan a la deriva en un barco vacío. Con Buster Keaton.",
    item: "the-navigator-1924_202507", files: [["The Navigator (1924).mp4", 1080]],
  },
  {
    tt: "tt0015841", name: "El estudiante novato", year: 1925, min: 76, genres: ["Comedia", "Cine mudo"],
    desc: "Un novato ingenuo intenta ser el más popular de la universidad metiéndose en el equipo de fútbol. Con Harold Lloyd.",
    item: "HaroldLloydTheFreshman1925", files: [["THE FRESHMAN (1925) Harold Lloyd HDmp4.mp4", 720]],
  },
  {
    tt: "tt0034012", name: "Serenata nostálgica", year: 1941, min: 120, genres: ["Drama", "Romance"],
    desc: "Una mujer a punto de separarse recuerda su matrimonio a través de unos discos. Con Cary Grant e Irene Dunne.",
    item: "penny-serenade_202408", files: [["Cary Grant 1941 - Penny Serenade/Penny Serenade.mp4", 1080]],
  },
  {
    tt: "tt0039757", name: "La casa roja", year: 1947, min: 100, genres: ["Suspense"],
    desc: "Un granjero prohíbe a los jóvenes entrar en el bosque donde está la casa roja, y esconde el motivo. Con Edward G. Robinson.",
    item: "TheRedHouseVideoAudioUpgrade", files: [["TheRedHouseVideoAudioUpgrade.mp4", 536]],
  },
  {
    tt: "tt0040427", name: "Orden: caza sin cuartel", year: 1948, min: 79, genres: ["Cine negro"],
    desc: "La policía de Los Ángeles persigue a un ladrón brillante que ha matado a un agente.",
    item: "he-walked-by-night-1948_202405", files: [["He Walked By Night 1948.mp4", 720]],
  },
  {
    tt: "tt0039566", name: "Vivir con papá", year: 1947, min: 118, genres: ["Comedia", "Familiar"],
    desc: "Un padre muy estricto intenta gobernar su casa del Nueva York de 1880, donde manda su mujer. Con William Powell y Elizabeth Taylor.",
    item: "life-with-father-1947-elizabeth-taylor-william-powell-comedy-family", files: [["Life with Father (1947) Elizabeth Taylor, William Powell ｜ Comedy, Family ｜ Subtitled.mp4", 720]],
  },
  {
    tt: "tt0043142", name: "Mujer en fuga", year: 1950, min: 78, genres: ["Cine negro"],
    desc: "Una mujer busca por San Francisco a su marido, testigo de un crimen, antes de que lo encuentre el asesino.",
    item: "womanontherun1950_202001", files: [["Woman on the Run (1950).mp4", 1080]],
  },
  {
    tt: "tt0037576", name: "El capitán Kidd", year: 1945, min: 88, genres: ["Aventura"],
    desc: "El pirata William Kidd engaña al rey para escoltar un barco cargado de tesoros. Con Charles Laughton.",
    item: "CAPTAINKIDDVideoQualityUpgrade", files: [["CAPTAIN KIDD video quality upgrade.mp4", 720]],
  },
  {
    tt: "tt0031322", name: "Locos del aire", year: 1939, min: 65, genres: ["Comedia"],
    desc: "El Gordo y el Flaco se alistan en la Legión Extranjera para olvidar un desengaño amoroso.",
    item: "laurel-and-hardy-the-flying-deuces-1939-hd", files: [["Laurel and Hardy - The Flying Deuces (1939) [HD].mp4", 720]],
  },
  {
    tt: "tt0031593", name: "Tú y yo", year: 1939, min: 87, genres: ["Romance", "Drama"],
    desc: "Dos desconocidos comprometidos se enamoran en un barco y quedan en verse seis meses después en el Empire State. Con Irene Dunne y Charles Boyer.",
    item: "LoveAffair", files: [["LoveAffair.mp4", 480]],
  },
  {
    tt: "tt0039645", name: "Morena y peligrosa", year: 1947, min: 87, genres: ["Comedia"],
    desc: "Un fotógrafo de bebés se hace pasar por detective y acaba metido en un caso de verdad. Con Bob Hope.",
    item: "MyFavoriteBrunette19478000k", files: [["My Favorite Brunette (1947) - 3700k.mp4", 720]],
  },
  {
    tt: "tt0068713", name: "Pánico en el Transiberiano", year: 1972, min: 88, genres: ["Terror"],
    desc: "Un antropólogo sube al Transiberiano una criatura congelada que despierta en pleno viaje. Con Christopher Lee y Peter Cushing.",
    item: "Horror_Express", files: [["Horror_Express.mp4", 480]],
  },
  {
    tt: "tt0011439", name: "La marca del Zorro", year: 1920, min: 104, genres: ["Aventura", "Cine mudo"],
    desc: "Un noble que se finge cobarde defiende a los pobres de California con una máscara y una espada. Con Douglas Fairbanks.",
    item: "the-mark-of-zorro-1920-by-fred-niblo", files: [["The.Mark.Of.Zorro.1920.720p.WEBRip.x264.AAC-[YTS.MX].mp4", 964]],
  },
  {
    tt: "tt0052969", name: "Las musarañas asesinas", year: 1959, min: 69, genres: ["Terror", "Ciencia ficción"],
    desc: "Un grupo aislado en una isla es atacado por musarañas gigantes creadas en un laboratorio.",
    item: "The_Killer_Shrews_1959", files: [["The_Killer_Shrews.mp4", 480]],
  },
  {
    tt: "tt0048347", name: "El hombre del brazo de oro", year: 1955, min: 119, genres: ["Drama"],
    desc: "Un músico intenta dejar las drogas y las timbas al salir de la cárcel. Con Frank Sinatra y Kim Novak.",
    item: "the-man-with-the-golden-arm-1955-frank-sinatra-crime-drama-film-noir", files: [["The Man with the Golden Arm (1955) Frank Sinatra - Crime, Drama, Film-Noir.mp4", 720]],
  },
  {
    tt: "tt0055830", name: "El carnaval de las almas", year: 1962, min: 78, genres: ["Terror"],
    desc: "Tras sobrevivir a un accidente, una organista se siente atraída por un parque de atracciones abandonado y por un hombre que solo ella ve.",
    item: "carnival-of-souls-1962_202010", files: [["Carnival of Souls (1962).mp4", 720]],
  },
  {
    tt: "tt0015400", name: "El ladrón de Bagdad", year: 1924, min: 149, genres: ["Aventura", "Cine mudo"],
    desc: "Un ladrón se enamora de la hija del califa y debe traer el tesoro más raro del mundo. Con Douglas Fairbanks.",
    item: "the-thief-of-bagdad-1924-by-raoul-walsh", files: [["The.Thief.Of.Bagdad.1924.1080p.BluRay.x264.AAC5.1-[YTS.MX].mp4", 1072]],
  },
  {
    tt: "tt0042369", name: "Con las horas contadas", year: 1950, min: 83, genres: ["Cine negro"],
    desc: "Un hombre envenenado tiene un solo día para descubrir quién lo ha matado.",
    item: "doa_1949", files: [["doa_1949.mp4", 480]],
  },
  {
    tt: "tt0031580", name: "La pequeña princesa", year: 1939, min: 93, genres: ["Familiar", "Drama"],
    desc: "Una niña rica acaba de criada en su propio internado cuando dan por muerto a su padre en la guerra. Con Shirley Temple.",
    item: "little_princess", files: [["little_princess.mp4", 480]],
  },
  {
    tt: "tt0057298", name: "El gran McLintock", year: 1963, min: 127, genres: ["Oeste", "Comedia"],
    desc: "Un ganadero rico ve su vida patas arriba cuando su mujer vuelve al pueblo para pedirle el divorcio. Con John Wayne y Maureen O’Hara.",
    item: "Mclintock.avi", files: [["Mclintock.mp4", 480]],
  },
  {
    tt: "tt0031397", name: "Los viajes de Gulliver", year: 1939, min: 73, genres: ["Animación", "Aventura"],
    desc: "Un náufrago gigante despierta en Lilliput en plena disputa entre dos reinos diminutos. Largometraje de animación de los estudios Fleischer.",
    item: "gullivers_travels1939", files: [["gullivers_travels1939.mp4", 480]],
  },
  {
    tt: "tt0044789", name: "El cuarto hombre", year: 1952, min: 99, genres: ["Cine negro", "Suspense"],
    desc: "Acusado de un atraco que no cometió, un repartidor sigue el rastro de los verdaderos culpables hasta México.",
    item: "kansascityconfidencial", files: [["kansascityconfidencial.mp4", 480]],
  },
  {
    tt: "tt0041968", name: "Demasiado tarde para lágrimas", year: 1949, min: 93, genres: ["Cine negro", "Suspense"],
    desc: "A una pareja le cae del cielo una bolsa llena de dinero, y ella está dispuesta a todo para no devolverla. Con Lizabeth Scott.",
    item: "TooLateForTears1949", files: [["Too Late for Tears (1949).mp4", 480]],
  },
  {
    tt: "tt0045162", name: "Las nieves del Kilimanjaro", year: 1952, min: 113, genres: ["Drama", "Aventura"],
    desc: "Herido en África, un escritor repasa su vida y sus amores. Con Gregory Peck, Susan Hayward y Ava Gardner.",
    item: "Kilimanjaro", files: [["The_Snows_of_Kilimanjaro.mp4", 480]],
  },
  {
    tt: "tt0019421", name: "El héroe del río", year: 1928, min: 71, genres: ["Comedia", "Cine mudo"],
    desc: "El hijo torpe de un capitán de barco intenta ganarse a su padre en plena tormenta. Con Buster Keaton.",
    item: "SteamboatBill1928HDMovieBusterKeaton", files: [["Steamboat Bill - 1928 - HD movie (Buster Keaton).mp4", 720]],
  },
  {
    tt: "tt0038988", name: "El extraño amor de Martha Ivers", year: 1946, min: 116, genres: ["Cine negro", "Drama"],
    desc: "Un viejo amigo vuelve al pueblo y remueve el secreto que une a una poderosa empresaria con su marido. Con Barbara Stanwyck y Kirk Douglas.",
    item: "Martha_Ivers", files: [["Martha_Ivers.mp4", 480]],
  },
];
