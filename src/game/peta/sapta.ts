/** TUJUH BATU SAPTA: nama, warna, dan ikonnya. Urutannya sama di adegan, di layar, dan di hitungan. Model 3D-nya di tokoh/sapta.ts. */
export type IdSapta = "geni" | "surya" | "rimba" | "lumut" | "tirta" | "wengi" | "kembang";
export interface BatuSapta { id: IdSapta; warna: string; nama: string; /** wujud dan yang disimpannya */ wujud: string; simpan: string; /** ikon 9 x 9 di layar: # badan, + terang */ ikon: string[] }
export const SAPTA: BatuSapta[] = [
  { id: "geni", warna: "#ff7a4a", nama: "Batu Geni", wujud: "Permata segitiga merah", simpan: "bara pertama yang dinyalakan di lereng ini",
    ikon: ["...###...", "...#+#...", "..#++#...", "..#+###..", ".#++###..", ".#+####..", "#++####+.", "#+#####+#", ".#######."] },
  { id: "surya", warna: "#f6c24e", nama: "Batu Surya", wujud: "Permata bundar segi delapan", simpan: "hangat pagi yang membangunkan candi",
    ikon: ["..#####..", ".#++++##.", "#++##++##", "#+#####+#", "#+#####+#", "#+#####+#", "##+###+##", ".##+++##.", "..#####.."] },
  { id: "rimba", warna: "#9ae06a", nama: "Batu Rimba", wujud: "Permata segi enam bermuka kubus", simpan: "benih dari hutan yang pertama tumbuh",
    ikon: ["..#####..", ".##+++##.", "##+###+##", "#+##+##+#", "#+++#+++#", "#+##+##+#", "##+#+#+##", ".##+++##.", "...###..."] },
  { id: "lumut", warna: "#6fc4b0", nama: "Batu Lumut", wujud: "Permata persegi bertingkat", simpan: "waktu yang berjalan pelan di sela batu",
    ikon: ["..#####..", ".#+++++#.", ".#+###+#.", ".#+#+#+#.", ".#+#+#+#.", ".#+#+#+#.", ".#+###+#.", ".#+++++#.", "..#####.."] },
  { id: "tirta", warna: "#62b8ff", nama: "Batu Tirta", wujud: "Permata tetes air", simpan: "mata air pertama lereng ini",
    ikon: ["....#....", "....#....", "...#+#...", "..#+##...", "..#+###..", ".#+####..", ".#+###+#.", ".##+++##.", "..#####.."] },
  { id: "wengi", warna: "#b48cff", nama: "Batu Wengi", wujud: "Permata belah ketupat berinti cahaya", simpan: "malam pertama setelah gunung ini tidur",
    ikon: ["....#....", "...###...", "...#+#...", "..#+++#..", "..#+++#..", "..#+++#..", "...#+#...", "...###...", "....#...."] },
  { id: "kembang", warna: "#ff9ac4", nama: "Batu Kembang", wujud: "Kristal tiang bermata dua", simpan: "bunga yang mekar saat candi selesai dibangun",
    ikon: ["....#....", "...#+#...", "..#++##..", "..+++++..", "..#+#+#..", "..#+#+#..", "..+++++..", "...#+#...", "....#...."] },
];
