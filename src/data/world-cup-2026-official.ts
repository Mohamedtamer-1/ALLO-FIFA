/**
 * Official FIFA World Cup 2026 draw (48 teams, 12 groups A–L).
 * Group-stage fixtures follow FIFA match calendar (June 11–27, 2026).
 */

export interface TeamDef {
  id: string;
  name: string;
  code: string;
  flag: string;
}

export const OFFICIAL_GROUPS: Record<string, TeamDef[]> = {
  A: [
    { id: "mex", name: "Mexico", code: "MEX", flag: "mx" },
    { id: "kor", name: "South Korea", code: "KOR", flag: "kr" },
    { id: "cze", name: "Czech Republic", code: "CZE", flag: "cz" },
    { id: "rsa", name: "South Africa", code: "RSA", flag: "za" },
  ],
  B: [
    { id: "can", name: "Canada", code: "CAN", flag: "ca" },
    { id: "bih", name: "Bosnia and Herzegovina", code: "BIH", flag: "ba" },
    { id: "sui", name: "Switzerland", code: "SUI", flag: "ch" },
    { id: "qat", name: "Qatar", code: "QAT", flag: "qa" },
  ],
  C: [
    { id: "bra", name: "Brazil", code: "BRA", flag: "br" },
    { id: "mar", name: "Morocco", code: "MAR", flag: "ma" },
    { id: "hai", name: "Haiti", code: "HAI", flag: "ht" },
    { id: "sco", name: "Scotland", code: "SCO", flag: "gb-sct" },
  ],
  D: [
    { id: "usa", name: "United States", code: "USA", flag: "us" },
    { id: "par", name: "Paraguay", code: "PAR", flag: "py" },
    { id: "aus", name: "Australia", code: "AUS", flag: "au" },
    { id: "tur", name: "Turkey", code: "TUR", flag: "tr" },
  ],
  E: [
    { id: "ger", name: "Germany", code: "GER", flag: "de" },
    { id: "cur", name: "Curaçao", code: "CUW", flag: "cw" },
    { id: "civ", name: "Ivory Coast", code: "CIV", flag: "ci" },
    { id: "ecu", name: "Ecuador", code: "ECU", flag: "ec" },
  ],
  F: [
    { id: "ned", name: "Netherlands", code: "NED", flag: "nl" },
    { id: "jpn", name: "Japan", code: "JPN", flag: "jp" },
    { id: "swe", name: "Sweden", code: "SWE", flag: "se" },
    { id: "tun", name: "Tunisia", code: "TUN", flag: "tn" },
  ],
  G: [
    { id: "bel", name: "Belgium", code: "BEL", flag: "be" },
    { id: "egy", name: "Egypt", code: "EGY", flag: "eg" },
    { id: "irn", name: "Iran", code: "IRN", flag: "ir" },
    { id: "nzl", name: "New Zealand", code: "NZL", flag: "nz" },
  ],
  H: [
    { id: "esp", name: "Spain", code: "ESP", flag: "es" },
    { id: "cpv", name: "Cape Verde", code: "CPV", flag: "cv" },
    { id: "ksa", name: "Saudi Arabia", code: "KSA", flag: "sa" },
    { id: "uru", name: "Uruguay", code: "URU", flag: "uy" },
  ],
  I: [
    { id: "fra", name: "France", code: "FRA", flag: "fr" },
    { id: "sen", name: "Senegal", code: "SEN", flag: "sn" },
    { id: "irq", name: "Iraq", code: "IRQ", flag: "iq" },
    { id: "nor", name: "Norway", code: "NOR", flag: "no" },
  ],
  J: [
    { id: "arg", name: "Argentina", code: "ARG", flag: "ar" },
    { id: "alg", name: "Algeria", code: "ALG", flag: "dz" },
    { id: "aut", name: "Austria", code: "AUT", flag: "at" },
    { id: "jor", name: "Jordan", code: "JOR", flag: "jo" },
  ],
  K: [
    { id: "por", name: "Portugal", code: "POR", flag: "pt" },
    { id: "cod", name: "DR Congo", code: "COD", flag: "cd" },
    { id: "uzb", name: "Uzbekistan", code: "UZB", flag: "uz" },
    { id: "col", name: "Colombia", code: "COL", flag: "co" },
  ],
  L: [
    { id: "eng", name: "England", code: "ENG", flag: "gb-eng" },
    { id: "cro", name: "Croatia", code: "CRO", flag: "hr" },
    { id: "gha", name: "Ghana", code: "GHA", flag: "gh" },
    { id: "pan", name: "Panama", code: "PAN", flag: "pa" },
  ],
};

/** Matchday dates per group (FIFA group-stage calendar). */
export const GROUP_MATCHDAYS: Record<string, [string, string, string]> = {
  A: ["2026-06-11", "2026-06-18", "2026-06-24"],
  B: ["2026-06-12", "2026-06-18", "2026-06-24"],
  C: ["2026-06-13", "2026-06-19", "2026-06-24"],
  D: ["2026-06-12", "2026-06-19", "2026-06-25"],
  E: ["2026-06-14", "2026-06-20", "2026-06-25"],
  F: ["2026-06-14", "2026-06-20", "2026-06-25"],
  G: ["2026-06-15", "2026-06-21", "2026-06-26"],
  H: ["2026-06-15", "2026-06-21", "2026-06-26"],
  I: ["2026-06-16", "2026-06-22", "2026-06-26"],
  J: ["2026-06-16", "2026-06-22", "2026-06-27"],
  K: ["2026-06-17", "2026-06-23", "2026-06-27"],
  L: ["2026-06-17", "2026-06-23", "2026-06-27"],
};

/** Standard round-robin pairings (team indices 0–3). */
export const ROUND_ROBIN = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
  [0, 3],
  [1, 2],
] as const;

/** Opening fixtures with official FIFA kickoff times (UTC). */
export const OPENING_FIXTURES: Array<{
  group: string;
  home: string;
  away: string;
  kickoffAt: string;
}> = [
  { group: "A", home: "mex", away: "rsa", kickoffAt: "2026-06-11T19:00:00.000Z" },
  { group: "A", home: "kor", away: "cze", kickoffAt: "2026-06-11T22:00:00.000Z" },
  { group: "B", home: "can", away: "bih", kickoffAt: "2026-06-12T18:00:00.000Z" },
  { group: "D", home: "usa", away: "par", kickoffAt: "2026-06-12T20:00:00.000Z" },
  { group: "D", home: "aus", away: "tur", kickoffAt: "2026-06-13T00:00:00.000Z" },
  { group: "C", home: "bra", away: "sco", kickoffAt: "2026-06-13T18:00:00.000Z" },
  { group: "C", home: "mar", away: "hai", kickoffAt: "2026-06-13T21:00:00.000Z" },
];

export const REPRESENTATIVE_SQUADS: Record<string, Array<{ name: string; position: string }>> = {
  mex: [
    { name: "Guillermo Ochoa", position: "Goalkeeper" },
    { name: "Edson Alvarez", position: "Midfielder" },
    { name: "Hector Herrera", position: "Midfielder" },
    { name: "Alexis Vega", position: "Forward" },
    { name: "Santiago Gimenez", position: "Forward" },
  ],
  kor: [
    { name: "Kim Seung-gyu", position: "Goalkeeper" },
    { name: "Kim Min-jae", position: "Defender" },
    { name: "Son Heung-min", position: "Forward" },
    { name: "Lee Kang-in", position: "Midfielder" },
    { name: "Hwang Hee-chan", position: "Forward" },
  ],
  cze: [
    { name: "Tomas Vaclik", position: "Goalkeeper" },
    { name: "Tomas Soucek", position: "Midfielder" },
    { name: "Patrik Schick", position: "Forward" },
    { name: "Vladimir Coufal", position: "Defender" },
  ],
  rsa: [
    { name: "Ronwen Williams", position: "Goalkeeper" },
    { name: "Percy Tau", position: "Forward" },
    { name: "Themba Zwane", position: "Midfielder" },
    { name: "Grant Kekana", position: "Defender" },
  ],
  can: [
    { name: "Dayne St. Clair", position: "Goalkeeper" },
    { name: "Alphonso Davies", position: "Defender" },
    { name: "Jonathan David", position: "Forward" },
    { name: "Stephen Eustáquio", position: "Midfielder" },
    { name: "Tajon Buchanan", position: "Forward" },
  ],
  bih: [
    { name: "Ibrahim Sehic", position: "Goalkeeper" },
    { name: "Edin Dzeko", position: "Forward" },
    { name: "Miralem Pjanic", position: "Midfielder" },
    { name: "Sead Kolasinac", position: "Defender" },
  ],
  sui: [
    { name: "Yann Sommer", position: "Goalkeeper" },
    { name: "Granit Xhaka", position: "Midfielder" },
    { name: "Manuel Akanji", position: "Defender" },
    { name: "Breel Embolo", position: "Forward" },
  ],
  qat: [
    { name: "Saad Al-Sheeb", position: "Goalkeeper" },
    { name: "Akram Afif", position: "Forward" },
    { name: "Almoez Ali", position: "Forward" },
    { name: "Hassan Al-Haydos", position: "Midfielder" },
  ],
  bra: [
    { name: "Alisson", position: "Goalkeeper" },
    { name: "Marquinhos", position: "Defender" },
    { name: "Casemiro", position: "Midfielder" },
    { name: "Vinicius Jr", position: "Forward" },
    { name: "Rodrygo", position: "Forward" },
  ],
  mar: [
    { name: "Yassine Bounou", position: "Goalkeeper" },
    { name: "Achraf Hakimi", position: "Defender" },
    { name: "Sofyan Amrabat", position: "Midfielder" },
    { name: "Youssef En-Nesyri", position: "Forward" },
  ],
  hai: [
    { name: "Johny Placide", position: "Goalkeeper" },
    { name: "Duckens Nazon", position: "Forward" },
    { name: "Zachary Herivaux", position: "Midfielder" },
  ],
  sco: [
    { name: "Angus Gunn", position: "Goalkeeper" },
    { name: "Andrew Robertson", position: "Defender" },
    { name: "Scott McTominay", position: "Midfielder" },
    { name: "Che Adams", position: "Forward" },
  ],
  usa: [
    { name: "Matt Turner", position: "Goalkeeper" },
    { name: "Christian Pulisic", position: "Forward" },
    { name: "Tyler Adams", position: "Midfielder" },
    { name: "Weston McKennie", position: "Midfielder" },
    { name: "Gio Reyna", position: "Midfielder" },
  ],
  par: [
    { name: "Anthony Silva", position: "Goalkeeper" },
    { name: "Miguel Almiron", position: "Midfielder" },
    { name: "Gustavo Gomez", position: "Defender" },
    { name: "Julio Enciso", position: "Midfielder" },
  ],
  aus: [
    { name: "Mathew Ryan", position: "Goalkeeper" },
    { name: "Harry Souttar", position: "Defender" },
    { name: "Jackson Irvine", position: "Midfielder" },
    { name: "Mitchell Duke", position: "Forward" },
  ],
  tur: [
    { name: "Ugurcan Cakir", position: "Goalkeeper" },
    { name: "Hakan Calhanoglu", position: "Midfielder" },
    { name: "Arda Guler", position: "Midfielder" },
    { name: "Kenan Yildiz", position: "Forward" },
  ],
  ger: [
    { name: "Manuel Neuer", position: "Goalkeeper" },
    { name: "Joshua Kimmich", position: "Midfielder" },
    { name: "Florian Wirtz", position: "Midfielder" },
    { name: "Jamal Musiala", position: "Midfielder" },
    { name: "Kai Havertz", position: "Forward" },
  ],
  cur: [
    { name: "Eloy Room", position: "Goalkeeper" },
    { name: "Leandro Bacuna", position: "Midfielder" },
    { name: "Rangelo Janga", position: "Forward" },
  ],
  civ: [
    { name: "Badra Ali Sangare", position: "Goalkeeper" },
    { name: "Sebastien Haller", position: "Forward" },
    { name: "Franck Kessie", position: "Midfielder" },
    { name: "Nicolas Pepe", position: "Forward" },
  ],
  ecu: [
    { name: "Hernan Galindez", position: "Goalkeeper" },
    { name: "Enner Valencia", position: "Forward" },
    { name: "Moisés Caicedo", position: "Midfielder" },
    { name: "Pervis Estupinan", position: "Defender" },
  ],
  ned: [
    { name: "Bart Verbruggen", position: "Goalkeeper" },
    { name: "Virgil van Dijk", position: "Defender" },
    { name: "Frenkie de Jong", position: "Midfielder" },
    { name: "Memphis Depay", position: "Forward" },
    { name: "Cody Gakpo", position: "Forward" },
  ],
  jpn: [
    { name: "Keisuke Osako", position: "Goalkeeper" },
    { name: "Takefusa Kubo", position: "Forward" },
    { name: "Kaoru Mitoma", position: "Forward" },
    { name: "Wataru Endo", position: "Midfielder" },
    { name: "Takehiro Tomiyasu", position: "Defender" },
  ],
  swe: [
    { name: "Robin Olsen", position: "Goalkeeper" },
    { name: "Alexander Isak", position: "Forward" },
    { name: "Emil Forsberg", position: "Midfielder" },
    { name: "Victor Lindelof", position: "Defender" },
  ],
  tun: [
    { name: "Aymen Dahmen", position: "Goalkeeper" },
    { name: "Wahbi Khazri", position: "Forward" },
    { name: "Ellyes Skhiri", position: "Midfielder" },
  ],
  bel: [
    { name: "Koen Casteels", position: "Goalkeeper" },
    { name: "Kevin De Bruyne", position: "Midfielder" },
    { name: "Romelu Lukaku", position: "Forward" },
    { name: "Jeremy Doku", position: "Forward" },
  ],
  egy: [
    { name: "Mohamed El Shenawy", position: "Goalkeeper" },
    { name: "Mohamed Salah", position: "Forward" },
    { name: "Omar Marmoush", position: "Forward" },
  ],
  irn: [
    { name: "Alireza Beiranvand", position: "Goalkeeper" },
    { name: "Mehdi Taremi", position: "Forward" },
    { name: "Sardar Azmoun", position: "Forward" },
  ],
  nzl: [
    { name: "Oliver Sail", position: "Goalkeeper" },
    { name: "Chris Wood", position: "Forward" },
    { name: "Winston Reid", position: "Defender" },
  ],
  esp: [
    { name: "Unai Simon", position: "Goalkeeper" },
    { name: "Pedri", position: "Midfielder" },
    { name: "Rodri", position: "Midfielder" },
    { name: "Lamine Yamal", position: "Forward" },
    { name: "Alvaro Morata", position: "Forward" },
  ],
  cpv: [
    { name: "Vozinha", position: "Goalkeeper" },
    { name: "Ryan Mendes", position: "Forward" },
    { name: "Jovane Cabral", position: "Forward" },
  ],
  ksa: [
    { name: "Mohammed Al-Owais", position: "Goalkeeper" },
    { name: "Salem Al-Dawsari", position: "Midfielder" },
    { name: "Firas Al-Buraikan", position: "Forward" },
  ],
  uru: [
    { name: "Sergio Rochet", position: "Goalkeeper" },
    { name: "Federico Valverde", position: "Midfielder" },
    { name: "Darwin Nunez", position: "Forward" },
    { name: "Luis Suarez", position: "Forward" },
  ],
  fra: [
    { name: "Mike Maignan", position: "Goalkeeper" },
    { name: "Kylian Mbappe", position: "Forward" },
    { name: "Antoine Griezmann", position: "Forward" },
    { name: "William Saliba", position: "Defender" },
  ],
  sen: [
    { name: "Edouard Mendy", position: "Goalkeeper" },
    { name: "Sadio Mane", position: "Forward" },
    { name: "Kalidou Koulibaly", position: "Defender" },
  ],
  irq: [
    { name: "Jalil Hassan", position: "Goalkeeper" },
    { name: "Aymen Hussein", position: "Forward" },
    { name: "Zidane Iqbal", position: "Midfielder" },
  ],
  nor: [
    { name: "Orjan Nyland", position: "Goalkeeper" },
    { name: "Erling Haaland", position: "Forward" },
    { name: "Martin Odegaard", position: "Midfielder" },
  ],
  arg: [
    { name: "Emiliano Martinez", position: "Goalkeeper" },
    { name: "Lionel Messi", position: "Forward" },
    { name: "Julian Alvarez", position: "Forward" },
    { name: "Rodrigo De Paul", position: "Midfielder" },
  ],
  alg: [
    { name: "Raïs M'Bolhi", position: "Goalkeeper" },
    { name: "Riyad Mahrez", position: "Forward" },
    { name: "Ismaël Bennacer", position: "Midfielder" },
  ],
  aut: [
    { name: "Patrick Pentz", position: "Goalkeeper" },
    { name: "David Alaba", position: "Defender" },
    { name: "Marko Arnautovic", position: "Forward" },
  ],
  jor: [
    { name: "Yazid Abu Layla", position: "Goalkeeper" },
    { name: "Musab Al-Rawashdeh", position: "Forward" },
  ],
  por: [
    { name: "Diogo Costa", position: "Goalkeeper" },
    { name: "Cristiano Ronaldo", position: "Forward" },
    { name: "Bruno Fernandes", position: "Midfielder" },
    { name: "Bernardo Silva", position: "Midfielder" },
  ],
  cod: [
    { name: "Joel Kiassumbua", position: "Goalkeeper" },
    { name: "Yoane Wissa", position: "Forward" },
    { name: "Chancel Mbemba", position: "Defender" },
  ],
  uzb: [
    { name: "Utkir Yusupov", position: "Goalkeeper" },
    { name: "Eldor Shomurodov", position: "Forward" },
  ],
  col: [
    { name: "Camilo Vargas", position: "Goalkeeper" },
    { name: "Luis Diaz", position: "Forward" },
    { name: "James Rodriguez", position: "Midfielder" },
  ],
  eng: [
    { name: "Jordan Pickford", position: "Goalkeeper" },
    { name: "Harry Kane", position: "Forward" },
    { name: "Jude Bellingham", position: "Midfielder" },
    { name: "Bukayo Saka", position: "Forward" },
  ],
  cro: [
    { name: "Dominik Livakovic", position: "Goalkeeper" },
    { name: "Luka Modric", position: "Midfielder" },
    { name: "Joško Gvardiol", position: "Defender" },
  ],
  gha: [
    { name: "Lawrence Ati-Zigi", position: "Goalkeeper" },
    { name: "Mohammed Kudus", position: "Forward" },
    { name: "Thomas Partey", position: "Midfielder" },
  ],
  pan: [
    { name: "Orlando Mosquera", position: "Goalkeeper" },
    { name: "Jose Fajardo", position: "Forward" },
    { name: "Anibal Godoy", position: "Midfielder" },
  ],
};
