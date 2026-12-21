// v2.69 — Asesmen PK: RRI (Risiko Residivisme Indonesia),
// Kebutuhan Kriminogenik, ISPN (Instrumen Screening Penempatan
// Narapidana). Isi pertanyaan/skor persis blanko Litmas PB 2026
// kiriman Fayhsa + preview yang disetujui; rumus penormaan ISPN
// dan nilai 66 jenis tindak pidana (+ pilihan kosong bernilai 0)
// persis Master_form_ISPN_New.xlsx. Satu sumber definisi: server
// menghitung skor dari jawaban tersimpan (browser tidak dipercaya),
// form mengambil definisi ini lewat GET /api/asesmen/definisi.
// Pedoman RRI/Kriminogenik versi 02 Tahun 2021.
'use strict';

const RRI_A = [
 {
  "q": "Apakah pada saat narapidana/klien pemasyarakatan pertama kali ditahan masih berusia 16 tahun atau di bawah 16 tahun?",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    3
   ]
  ]
 },
 {
  "q": "Apakah narapidana/klien pemasyarakatan pernah dihukum oleh pengadilan dan divonis hukuman penjara?",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    1
   ]
  ]
 },
 {
  "q": "Berapa jumlah pasal yang dipidanakan kepada narapidana/klien pemasyarakatan untuk kejahatan saat ini?",
  "opts": [
   [
    "1 – 2",
    0
   ],
   [
    "3 atau lebih",
    1
   ]
  ]
 },
 {
  "q": "Apakah narapidana/klien pemasyarakatan pernah melakukan pelanggaran ketika sedang menjalani program reintegrasi? (Contoh: pelanggaran ketentuan reintegrasi dan/atau pelanggaran hukum/hukum adat/norma masyarakat)",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    1
   ]
  ]
 },
 {
  "q": "Apakah narapidana/klien pemasyarakatan pernah mendapatkan vonis sebelumnya? (Tidak termasuk vonis untuk kejahatan yang sekarang dan tidak mempertimbangkan jumlah pasal yang dipidanakan)",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "1 – 2",
    2
   ],
   [
    "3 atau lebih",
    4
   ]
  ]
 },
 {
  "q": "Apakah ada catatan perilaku buruk/menyimpang yang dilakukan oleh narapidana/klien pemasyarakatan selama berada di dalam Rutan/Lapas/Bapas?",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    1
   ]
  ]
 },
 {
  "q": "Apakah narapidana/klien pemasyarakatan pernah diskors atau dikeluarkan dari sekolah?",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    1
   ]
  ]
 },
 {
  "q": "Apakah ada anggota keluarga dan/atau pasangan narapidana/klien pemasyarakatan yang pernah diproses secara hukum/mendapatkan vonis dari Hakim? (apapun bentuk vonisnya)",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    1
   ]
  ]
 },
 {
  "q": "Apakah narapidana/klien pemasyarakatan pernah menggunakan narkotika/obat-obatan terlarang dan/atau mengonsumsi minuman beralkohol secara berlebihan?",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Alkohol",
    1
   ],
   [
    "Narkotika",
    2
   ],
   [
    "Keduanya",
    3
   ]
  ]
 },
 {
  "q": "Apakah narapidana/klien pemasyarakatan pernah menganggur secara terus-menerus/berturut-turut selama 12 bulan atau lebih?",
  "opts": [
   [
    "Tidak",
    0
   ],
   [
    "Ya",
    1
   ]
  ]
 }
];
const RRI_B = [
 "Apakah tindak pidana yang dilakukan narapidana/klien pemasyarakatan pada saat ini merupakan peningkatan dari tindak pidana yang pernah dilakukan sebelumnya? (pertanyaan ini hanya berlaku pada narapidana/klien pemasyarakatan yang pernah melakukan tindakan kriminal sebelumnya)",
 "Apakah ada sejarah tindak kekerasan yang dilakukan oleh narapidana/klien pemasyarakatan sebelum berusia 15 tahun?",
 "Apakah narapidana/klien pemasyarakatan pernah menjadi pelaku atau korban kekerasan dalam rumah tangga?",
 "Apakah narapidana/klien pemasyarakatan pernah melakukan tindak pidana kekerasan/kejahatan seksual atau tindak pidana terorisme/separatisme, baik pada kasus yang sekarang maupun kasus sebelumnya?"
];
const RRI_C = [
 "Apakah narapidana/klien pemasyarakatan pernah melahirkan sebelum berusia 20 (dua puluh) tahun?",
 "Apakah narapidana/klien pemasyarakatan pernah mengalami masalah dalam merawat/membesarkan anak?",
 "Apakah narapidana/klien pemasyarakatan pernah terlibat dalam praktik dan/atau jaringan prostitusi, baik sebagai orang yang mengelola jaringan prostitusi (mucikari/“mami”), atau sebagai pekerja seks komersial?"
];
const RRI_D = [
 "Apakah narapidana/klien pemasyarakatan pernah terlibat dalam jaringan pengedar narkotika/obat-obatan terlarang?",
 "Apakah narapidana/klien pemasyarakatan menilai penggunaan narkotika/obat-obatan terlarang oleh dirinya adalah sesuatu yang wajar/tidak apa-apa? Atau narapidana/klien pemasyarakatan melakukan pembenaran atas penggunaan narkotika/obat-obatan terlarang yang dilakukannya?",
 "Apakah narapidana/klien pemasyarakatan memiliki sejarah penggunaan narkotika/obat-obatan terlarang sebelumnya (penggunaan rutin/berulang)?"
];
const KRIM_GROUPS = [
 {
  "title": "Keluarga dan Pernikahan",
  "acuan": [
   "0–1",
   "2–3",
   "4–5",
   "6"
  ],
  "ranges": [
   [
    1,
    "RENDAH"
   ],
   [
    3,
    "SEDANG"
   ],
   [
    5,
    "TINGGI"
   ],
   [
    999,
    "SANGAT TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "1",
    "q": "Apakah narapidana/klien pemasyarakatan mempunyai hubungan yang baik dengan pasangan mereka?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Sebagian",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "2",
    "q": "Apakah narapidana/klien pemasyarakatan mempunyai hubungan yang baik dengan orangtua atau wali mereka?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Hanya salah satu",
      1
     ],
     [
      "Keduanya",
      0
     ]
    ]
   },
   {
    "n": "3",
    "q": "Apakah narapidana/klien pemasyarakatan mempunyai hubungan yang baik dengan anggota keluarga lainnya?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Sebagian",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   }
  ]
 },
 {
  "title": "Pendidikan dan Pekerjaan",
  "acuan": [
   "0–2",
   "3–6",
   "7–8",
   "9 – 10"
  ],
  "ranges": [
   [
    2,
    "RENDAH"
   ],
   [
    6,
    "SEDANG"
   ],
   [
    8,
    "TINGGI"
   ],
   [
    999,
    "SANGAT TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "4",
    "q": "Apakah narapidana/klien pemasyarakatan dapat membaca dan menulis?",
    "opts": [
     [
      "Tidak",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "5",
    "q": "Apakah narapidana/klien pemasyarakatan menyelesaikan pendidikan yang tinggi?",
    "opts": [
     [
      "Tidak",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "6A",
    "q": "Apakah narapidana menganggur sebelum menjalani pidana sekarang?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "6B",
    "q": "Apakah narapidana/klien pemasyarakatan mengikuti program pembinaan kemandirian di dalam Lapas/Bapas selama 12 bulan terakhir?",
    "opts": [
     [
      "Tidak",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "7",
    "q": "Apakah narapidana/klien pemasyarakatan menghabiskan kurang-lebih setengah waktunya dalam keadaan menganggur/tidak bekerja ketika berada di masyarakat?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "8",
    "q": "Apakah narapidana/klien pemasyarakatan merasa kegiatannya di tempat kerja/sekolah/universitas bermakna?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Perlu dikembangkan",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "9",
    "q": "Apakah narapidana/klien pemasyarakatan dapat berhubungan baik dengan rekan kerja/teman sekolah/kuliah?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Perlu dikembangkan",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "10",
    "q": "Apakah narapidana/klien pemasyarakatan berhubungan baik dengan atasan di tempat kerja atau dengan pengajar di institusi pendidikan tempat ia belajar?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Perlu dikembangkan",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   }
  ]
 },
 {
  "title": "Penggunaan Narkotika, Obat-obatan Terlarang, dan Konsumsi Alkohol",
  "acuan": [
   "0–1",
   "2–4",
   "5",
   "6"
  ],
  "ranges": [
   [
    1,
    "RENDAH"
   ],
   [
    4,
    "SEDANG"
   ],
   [
    5,
    "TINGGI"
   ],
   [
    999,
    "SANGAT TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "11",
    "q": "Apakah narapidana/klien pemasyarakatan secara rutin menggunakan narkotika, obat-obatan terlarang, dan/atau alkohol sebelum mengalami permasalahan hukum?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "12",
    "q": "Apakah tindakan kriminal narapidana/klien pemasyarakatan disebabkan oleh penggunaan narkotika, obat-obatan terlarang, dan/atau alkohol?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "13",
    "q": "Apakah narapidana/klien pemasyarakatan menggunakan narkotika/obat-obatan terlarang/alkohol selama di dalam Lapas/Rutan atau pada saat menjalani program reintegrasi?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "14",
    "q": "Apakah penggunaan narkotika/obat-obatan terlarang/alkohol oleh narapidana/klien pemasyarakatan berdampak negatif pada pekerjaan dan/atau pendidikannya?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "15",
    "q": "Apakah penggunaan narkotika/obat-obatan terlarang/alkohol oleh narapidana/klien pemasyarakatan berdampak negatif pada hubungan dengan pasangannya dan/atau hubungan dengan anggota keluarga?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "16",
    "q": "Apakah penggunaan narkotika/obat-obatan terlarang/alkohol oleh narapidana/klien pemasyarakatan berdampak negatif pada kesehatan dirinya?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   }
  ]
 },
 {
  "title": "Hubungan Sosial",
  "acuan": [
   "0–1",
   "2–3",
   "4",
   "5"
  ],
  "ranges": [
   [
    1,
    "RENDAH"
   ],
   [
    3,
    "SEDANG"
   ],
   [
    4,
    "TINGGI"
   ],
   [
    999,
    "SANGAT TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "17",
    "q": "Apakah narapidana/klien pemasyarakatan melakukan tindak kriminal yang sekarang dengan teman/rekannya?",
    "opts": [
     [
      "Ya",
      1
     ],
     [
      "Tidak",
      0
     ]
    ]
   },
   {
    "n": "18",
    "q": "Apakah narapidana/klien pemasyarakatan anggota dari suatu kelompok/organisasi/grup yang melakukan aktivitas kriminal?",
    "opts": [
     [
      "Ya",
      1
     ],
     [
      "Tidak",
      0
     ]
    ]
   },
   {
    "n": "19",
    "q": "Apakah narapidana mempunyai teman selama di dalam Lapas/Rutan?",
    "opts": [
     [
      "Ya",
      0
     ],
     [
      "Tidak",
      1
     ]
    ]
   },
   {
    "n": "20",
    "q": "Apakah narapidana/klien pemasyarakatan mempunyai teman dan rekan yang pro-sosial?",
    "opts": [
     [
      "Ya",
      0
     ],
     [
      "Terbatas",
      1
     ],
     [
      "Tidak",
      2
     ]
    ]
   }
  ]
 },
 {
  "title": "Waktu Luang/Rekreasi",
  "acuan": [
   "0",
   "1",
   "2",
   "–"
  ],
  "ranges": [
   [
    0,
    "RENDAH"
   ],
   [
    1,
    "SEDANG"
   ],
   [
    999,
    "TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "21",
    "q": "Apakah narapidana/klien pemasyarakatan melibatkan diri dalam kegiatan yang konstruktif dan bermanfaat?",
    "opts": [
     [
      "Ya",
      0
     ],
     [
      "Tidak",
      1
     ]
    ]
   },
   {
    "n": "22",
    "q": "Apakah narapidana/klien pemasyarakatan memiliki terlalu banyak waktu luang?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   }
  ]
 },
 {
  "title": "Manajemen Keuangan",
  "acuan": [
   "0",
   "1",
   "2",
   "–"
  ],
  "ranges": [
   [
    0,
    "RENDAH"
   ],
   [
    1,
    "SEDANG"
   ],
   [
    999,
    "TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "23",
    "q": "Apakah masalah kesulitan keuangan menyebabkan narapidana/klien pemasyarakatan melakukan tindak pidana yang sekarang?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "24",
    "q": "Apakah narapidana/klien pemasyarakatan memiliki utang yang sulit dibayarnya?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   }
  ]
 },
 {
  "title": "Sikap Anti-Sosial/Pandangan terhadap Tindak Kriminal",
  "acuan": [
   "0–1",
   "2–4",
   "5–6",
   "7"
  ],
  "ranges": [
   [
    1,
    "RENDAH"
   ],
   [
    4,
    "SEDANG"
   ],
   [
    6,
    "TINGGI"
   ],
   [
    999,
    "SANGAT TINGGI"
   ]
  ],
  "qs": [
   {
    "n": "25",
    "q": "Apakah narapidana/klien pemasyarakatan memiliki sikap/penilaian negatif terhadap sistem peradilan pidana?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "26",
    "q": "Apakah narapidana/klien pemasyarakatan menunjukkan rasa empati terhadap korban dari kejahatannya?",
    "opts": [
     [
      "Tidak",
      2
     ],
     [
      "Sedikit",
      1
     ],
     [
      "Ya",
      0
     ]
    ]
   },
   {
    "n": "27",
    "q": "Apakah narapidana/klien pemasyarakatan memiliki riwayat kejahatan menggunakan kekerasan dan/atau kekerasan seksual yang berulang?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Perhatian",
      1
     ],
     [
      "Ya",
      2
     ]
    ]
   },
   {
    "n": "28",
    "q": "Apakah narapidana/klien pemasyarakatan memiliki sikap negatif terhadap rehabilitasi/program layanan lainnya?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   },
   {
    "n": "29",
    "q": "Apakah narapidana/klien pemasyarakatan meyakini kejahatan adalah cara yang sah untuk memenuhi kebutuhan mereka?",
    "opts": [
     [
      "Tidak",
      0
     ],
     [
      "Ya",
      1
     ]
    ]
   }
  ]
 }
];
const KRIM_B1 = [
 "Apakah narapidana/klien pemasyarakatan memiliki sejarah melakukan kekerasan?",
 "Apakah narapidana/klien pemasyarakatan memiliki kejahatan karena tindakan tidak bermoral?",
 "Apakah narapidana/klien pemasyarakatan memiliki kejahatan karena kekerasan ekstremis atau terorisme?",
 "Apakah narapidana/klien pemasyarakatan pernah menjadi korban kekerasan (termasuk kekerasan dalam rumah tangga)?",
 "Apakah narapidana/klien pemasyarakatan terlibat dalam kejahatan luar biasa yang seharusnya diproses Peradilan?",
 "Apakah narapidana/klien pemasyarakatan memiliki kejahatan karena tindakan seperti korupsi atau penipuan?",
 "Apakah narapidana/klien pemasyarakatan kesulitan mengelola emosi mereka?",
 "Apakah narapidana/klien pemasyarakatan terlibat dalam kejahatan rasial (contoh: kejahatan berdasarkan ras atau agama)?",
 "Apakah narapidana/klien pemasyarakatan terlibat dalam kejahatan terkait dengan narkotika, seperti menyimpan, memanen, atau mengimpor?"
];
const KRIM_B2 = [
 "Apakah ada ancaman terhadap narapidana/klien pemasyarakatan dari pihak ketiga?",
 "Apakah narapidana/klien pemasyarakatan berkemungkinan menjadi tunawisma setelah dibebaskan?",
 "Apakah narapidana/klien pemasyarakatan memiliki masalah akomodasi/tempat tinggal (selain tunawisma)?",
 "Apakah narapidana/klien pemasyarakatan pernah dan/atau sedang menjadi target operasi oleh aparat penegak hukum?",
 "Apakah narapidana/klien pemasyarakatan memiliki masalah kepatuhan terhadap pihak otoritas?",
 "Apakah narapidana/klien pemasyarakatan memiliki kemampuan bersosialisasi yang kurang baik/buruk?",
 "Apakah narapidana/klien pemasyarakatan mengalami kesulitan belajar?",
 "Apakah narapidana/klien pemasyarakatan penyandang disabilitas?",
 "Apakah narapidana/klien pemasyarakatan pernah memiliki permasalahan terkait keimigrasian?"
];
const ISPN_DIMS = [
 {
  "title": "Dimensi Risiko Keamanan (security)",
  "short": "Keamanan",
  "items": [
   "Narapidana pernah berencana untuk melarikan diri dalam 6 bulan terakhir",
   "Narapidana pernah melarikan diri",
   "Narapidana mengajak orang lain untuk melarikan diri",
   "Apabila narapidana melarikan diri ia dapat mengancam/membahayakan orang lain, atau kelompok masyarakat di luar lapas/rutan",
   "Narapidana memiliki kelompok/jaringan di dalam lapas/rutan yang suatu waktu dapat membantunya untuk melarikan diri apabila dibutuhkan",
   "Narapidana memiliki kelompok/jaringan di luar lapas/rutan yang suatu waktu dapat membantunya untuk melarikan diri apabila dibutuhkan"
  ]
 },
 {
  "title": "Dimensi Risiko Keselamatan (safety)",
  "short": "Keselamatan",
  "items": [
   "Narapidana pernah melakukan tindak kekerasan kepada orang lain dalam 6 bulan terakhir",
   "Narapidana pernah terlibat dalam perkelahian secara individual yang berakibat korban meninggal, atau terluka sehingga membutuhkan perawatan medis",
   "Narapidana pernah melakukan tindak pidana dengan kekerasan sebelum berusia 18 tahun",
   "Narapidana pernah terlibat dalam perkelahian secara individual dengan menggunakan senjata tajam atau senjata api",
   "Narapidana pernah terlibat dalam perkelahian secara berkelompok terhadap individu/kelompok lain dalam 6 bulan terakhir",
   "Narapidana pernah menjadi anggota kelompok/organisasi/jaringan yang melakukan tindak kekerasan di masyarakat",
   "Narapidana pernah memegang peran penting di suatu kelompok/organisasi/jaringan yang melakukan tindak kekerasan di masyarakat",
   "Narapidana pernah mendapatkan pelatihan kemampuan militer (menggunakan senjata, merakit bom, melumpuhkan orang)",
   "Narapidana pernah menyakiti/melukai diri sendiri dalam 6 bulan terakhir"
  ]
 },
 {
  "title": "Dimensi Risiko Stabilitas (stability)",
  "short": "Stabilitas",
  "items": [
   "Narapidana pernah terlibat dalam aksi unjuk rasa di dalam rutan/lapas",
   "Narapidana pernah memegang posisi penting dalam aksi unjuk rasa di luar rutan/lapas (misalnya: pengorganisir, pemimpin unjuk rasa, koordinator lapangan)",
   "Narapidana pernah melakukan pelanggaran norma secara berulang di lingkungan masyarakat",
   "Narapidana pernah melakukan pelanggaran indisipliner di tempat kerja lebih dari 2x",
   "Narapidana pernah diberhentikan dari tempat kerja karena melakukan pelanggaran (di luar kasus pidana yang sedang dijalani)",
   "Narapidana memiliki kecenderungan melawan kepada Petugas dalam 6 bulan terakhir",
   "Narapidana memiliki kecenderungan anti sosial dalam 6 bulan terakhir",
   "Narapidana pernah melanggar aturan di Lapas/Rutan dalam 6 bulan terakhir"
  ]
 },
 {
  "title": "Dimensi Risiko Kemasyarakatan (society)",
  "short": "Kemasyarakatan",
  "items": [
   "Narapidana merupakan anggota aktif dari kelompok/jaringan yang berpotensi melakukan kegiatan melawan hukum",
   "Narapidana pernah atau masih menjadi anggota/partisan dari kelompok/organisasi massa berbasis kesukuan/etnis/keluargaan/marga yang melawan hukum",
   "Narapidana pernah atau masih menjadi anggota/partisan dari partai politik yang memiliki pengaruh untuk melanggar aturan/melawan hukum",
   "Narapidana memiliki pengaruh adat/budaya/sosial/ekonomi yang besar untuk melanggar aturan/melawan hukum",
   "Narapidana merupakan tokoh agama yang memiliki pengaruh untuk melanggar aturan/melawan hukum",
   "Narapidana memiliki kekuatan berdasarkan posisinya dalam organisasi kriminal",
   "Narapidana memiliki kekuatan berdasarkan posisinya dalam kelompok separatisme",
   "Narapidana memiliki kekuatan berdasarkan posisinya dalam kelompok/organisasi fundamentalis/ekstremis berbasis agama"
  ]
 }
];
// Nilai tindak pidana ISPN (sheet Database master; baris kosong = 0).
const ISPN_TINDAK_PIDANA = [
 [
  "Farmasi dan Kesehatan",
  0.61
 ],
 [
  "Fidusia (Pengalihan hak kepemilikan)",
  0.51
 ],
 [
  "Illegal Logging/Pembakaran liar",
  0.64
 ],
 [
  "ITE Informasi dan Transaksi Elektronik)",
  0.59
 ],
 [
  "Jinayat",
  0.46
 ],
 [
  "KDRT (Kekerasan dalam Rumah Tangga)",
  0.57
 ],
 [
  "Kealfaan mengakibatkan kematian/luka",
  0.47
 ],
 [
  "Kehutanan",
  0.53
 ],
 [
  "Keimigrasian",
  0.53
 ],
 [
  "Kejahatan Hak Cipta",
  0.51
 ],
 [
  "Kejahatan Merek",
  0.51
 ],
 [
  "Kejahatan terhadap asal usul perkawinan",
  0.42
 ],
 [
  "Kejahatan terhadap HAM",
  0.69
 ],
 [
  "Kejahatan terhadap keamanan negara (subversi)",
  0.42
 ],
 [
  "Kejahatan terhadap kemerdekaan orang lain",
  0.74
 ],
 [
  "Kejahatan terhadap Kesusilaan",
  0.75
 ],
 [
  "Kejahatan terhadap Keteriban Umum",
  0.55
 ],
 [
  "Kepabeanan",
  0.5
 ],
 [
  "Ketenagakerjaan",
  0.49
 ],
 [
  "Konservasi Sumber Daya Alam",
  0.54
 ],
 [
  "Korupsi",
  0.77
 ],
 [
  "Lalu Lintas",
  0.36
 ],
 [
  "Lingkungan Hidup",
  0.64
 ],
 [
  "Mata Uang",
  0.6
 ],
 [
  "Migas",
  0.59
 ],
 [
  "Narkotika & Psikotropika (Pemakai/Pengguna)",
  0.44
 ],
 [
  "Narkotika & Psikotropika (Penjual/Pengedar)",
  0.88
 ],
 [
  "Pangan",
  0.54
 ],
 [
  "Paten",
  0.53
 ],
 [
  "Pelayaran",
  0.49
 ],
 [
  "Pemalsuan",
  0.51
 ],
 [
  "Pembunuhan",
  0.85
 ],
 [
  "Pemerasaan, Pengancaman, Penculikan dan Perampokan",
  0.71
 ],
 [
  "Pemerintah Daerah",
  0.52
 ],
 [
  "Penadahan",
  0.45
 ],
 [
  "Pencucian Uang",
  0.69
 ],
 [
  "Pencurian",
  0.5
 ],
 [
  "Penempatan dan Perlindungan TKI",
  0.65
 ],
 [
  "Penganiayaan",
  0.55
 ],
 [
  "Pengelolaan Wilayah Pesisir",
  0.55
 ],
 [
  "Penggelapan",
  0.49
 ],
 [
  "Penghinaan",
  0.46
 ],
 [
  "Penipuan",
  0.54
 ],
 [
  "Penyiaran",
  0.56
 ],
 [
  "Peradilan Anak / ABH",
  0.59
 ],
 [
  "Perbankan",
  0.64
 ],
 [
  "Perdagangan Orang",
  0.73
 ],
 [
  "Perikanan",
  0.56
 ],
 [
  "Perjudian",
  0.35
 ],
 [
  "Perlindungan Anak",
  0.64
 ],
 [
  "Perpajakan",
  0.62
 ],
 [
  "Pertambangan",
  0.62
 ],
 [
  "Perumahan dan Pemukiman",
  0.51
 ],
 [
  "Perusakan dan Pembakaran",
  0.46
 ],
 [
  "Pidsus Cukai",
  0.52
 ],
 [
  "Pidsus Kehutanan",
  0.54
 ],
 [
  "Pidsus Pendidikan",
  0.42
 ],
 [
  "Pidsus Pra Peradilan",
  0.41
 ],
 [
  "Pidsus Terorisme",
  0.94
 ],
 [
  "Pornografi",
  0.76
 ],
 [
  "Pra Peradilan",
  0.4
 ],
 [
  "Rahasia Dagang",
  0.52
 ],
 [
  "Senjata Api, Senjata Tajam dan Bahan Peledak",
  0.8
 ],
 [
  "Sumpah Palsu dan Keterangan Palsu",
  0.49
 ],
 [
  "Tindak Pidana Ekonomi",
  0.6
 ],
 [
  "Uang Palsu dan Penggandaan",
  0.58
 ]
];

const RRI_KATEGORI = [[6, 'RENDAH'], [11, 'SEDANG'], [15, 'TINGGI'], [999, 'SANGAT TINGGI']];
const KRIM_TOTAL_KATEGORI = [[10, 'RENDAH'], [22, 'SEDANG'], [29, 'TINGGI'], [999, 'SANGAT TINGGI']];

function kategoriDari(ranges, skor) {
  for (const [batas, kat] of ranges) if (skor <= batas) return kat;
  return ranges[ranges.length - 1][1];
}
// Jawaban tersimpan bentuk indeks pilihan (bukan skor kiriman
// browser): rriA:[idx|null x10], rriB/rriC/rriD:[0|1|null],
// krim:[idx|null x30 urut kelompok], krimB1/krimB2:[0|1|null],
// ispn:[0|1|null x31 urut dimensi], ispnTp:[nama|null x4],
// lamaPidanaBulan, sisaPidanaBulan (angka|null).
function idxSah(v, maks) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < maks ? n : null;
}
function yaTidak(v) { return v === 1 || v === '1' || v === true ? 1 : (v === 0 || v === '0' || v === false ? 0 : null); }
function angka(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1200 ? n : null;
}
function hitungAsesmen(jawabanMentah) {
  const j = (jawabanMentah && typeof jawabanMentah === 'object') ? jawabanMentah : {};
  const ambil = (arr, n) => Array.from({ length: n }, (_, i) => (Array.isArray(arr) ? arr[i] : null));
  // --- RRI ---
  const rriAIdx = ambil(j.rriA, RRI_A.length).map((v, i) => idxSah(v, RRI_A[i].opts.length));
  const rriATotal = rriAIdx.reduce((s, v, i) => s + (v === null ? 0 : RRI_A[i].opts[v][1]), 0);
  const rriATerj = rriAIdx.filter(v => v !== null).length;
  const ceklis = (arr, n) => {
    const a = ambil(arr, n).map(yaTidak);
    return { jawaban: a, jumlahYa: a.filter(v => v === 1).length, terjawab: a.filter(v => v !== null).length };
  };
  const rri = {
    bagianA: { jawaban: rriAIdx, total: rriATotal, terjawab: rriATerj, lengkap: rriATerj === RRI_A.length,
      kategori: rriATerj === RRI_A.length ? kategoriDari(RRI_KATEGORI, rriATotal) : null },
    bagianB: ceklis(j.rriB, RRI_B.length),
    bagianC: ceklis(j.rriC, RRI_C.length),
    bagianD: ceklis(j.rriD, RRI_D.length),
  };
  // --- Kebutuhan Kriminogenik ---
  const krimIdx = ambil(j.krim, 30);
  let pos = 0, krimTotal = 0, krimTerj = 0;
  const perFaktor = KRIM_GROUPS.map(g => {
    let total = 0, terj = 0;
    const jawaban = g.qs.map(q => {
      const v = idxSah(krimIdx[pos++], q.opts.length);
      if (v !== null) { total += q.opts[v][1]; terj++; }
      return v;
    });
    krimTotal += total; krimTerj += terj;
    return { faktor: g.title, jawaban, total, terjawab: terj, jumlahSoal: g.qs.length,
      kategori: terj === g.qs.length ? kategoriDari(g.ranges, total) : null };
  });
  const krim = {
    perFaktor, total: krimTotal, terjawab: krimTerj, lengkap: krimTerj === 30,
    kategori: krimTerj === 30 ? kategoriDari(KRIM_TOTAL_KATEGORI, krimTotal) : null,
    bagianB1: ceklis(j.krimB1, KRIM_B1.length),
    bagianB2: ceklis(j.krimB2, KRIM_B2.length),
  };
  // --- ISPN (rumus master persis) ---
  const ispnIdx = ambil(j.ispn, 31).map(yaTidak);
  let p2 = 0;
  const dimensi = ISPN_DIMS.map(dm => {
    const jawaban = dm.items.map(() => ispnIdx[p2++]);
    const total = jawaban.reduce((s, v) => s + (v === 1 ? 1 : 0), 0);
    return { dimensi: dm.short, judul: dm.title, jawaban, total,
      terjawab: jawaban.filter(v => v !== null).length, penormaan: total * 0.25 };
  });
  const ispnTerj = ispnIdx.filter(v => v !== null).length;
  const totalDimensiRisiko = ((dimensi.reduce((s, x) => s + x.penormaan, 0) - 4.17) / 5.13) * 0.5;
  const lama = angka(j.lamaPidanaBulan), sisa = angka(j.sisaPidanaBulan);
  const totalLama = (((lama ?? 0) - 68) / 43) * 0.15;
  const totalSisa = (((sisa ?? 0) - 35) / 53) * 0.2;
  const tpMap = new Map(ISPN_TINDAK_PIDANA);
  const tpPilihan = ambil(j.ispnTp, 4).map(v => (typeof v === 'string' && tpMap.has(v) ? v : null));
  const tpNilai = tpPilihan.map(v => (v ? tpMap.get(v) : 0));
  const totalTp = ((tpNilai.reduce((s, v) => s + v, 0) - 0.79) / 0.22) * 0.15;
  const nilaiFinal = (totalDimensiRisiko + totalLama + totalSisa + totalTp) * 10 + 50;
  const rekomendasi = nilaiFinal <= 44.67 ? 'MINIMUM'
    : nilaiFinal <= 56.41 ? 'MEDIUM'
    : nilaiFinal <= 76.98 ? 'MAKSIMUM' : 'SUPER MAKSIMUM';
  const ispn = {
    dimensi, terjawab: ispnTerj, lengkap: ispnTerj === 31,
    totalDimensiRisiko, lamaPidanaBulan: lama, sisaPidanaBulan: sisa,
    totalLamaPidana: totalLama, totalSisaPidana: totalSisa,
    tindakPidana: tpPilihan, nilaiTindakPidana: tpNilai, totalSkorTindakPidana: totalTp,
    nilaiFinal, rekomendasi,
  };
  // --- Pemetaan risiko klien satu sumber ---
  // Utama RRI (instrumen risiko residivisme); ISPN cadangan bila
  // RRI belum lengkap tetapi ISPN lengkap. Badge existing hanya
  // Rendah/Sedang/Tinggi: Sangat Tinggi/Super Maksimum masuk
  // Tinggi, rincian aslinya tetap di risikoDetail + dokumen.
  let risikoBadge = null, risikoDetail = null, risikoSumber = null;
  if (rri.bagianA.lengkap) {
    const k = rri.bagianA.kategori;
    risikoBadge = k === 'RENDAH' ? 'Rendah' : k === 'SEDANG' ? 'Sedang' : 'Tinggi';
    risikoDetail = 'RRI ' + k.charAt(0) + k.slice(1).toLowerCase() + ' (skor ' + rriATotal + ')'
      + (ispn.lengkap ? ' • ISPN ' + rekomendasi.charAt(0) + rekomendasi.slice(1).toLowerCase()
        + ' (' + nilaiFinal.toFixed(2).replace('.', ',') + ')' : '');
    risikoSumber = 'RRI';
  } else if (ispn.lengkap) {
    risikoBadge = rekomendasi === 'MINIMUM' ? 'Rendah' : rekomendasi === 'MEDIUM' ? 'Sedang' : 'Tinggi';
    risikoDetail = 'ISPN ' + rekomendasi.charAt(0) + rekomendasi.slice(1).toLowerCase()
      + ' (' + nilaiFinal.toFixed(2).replace('.', ',') + ')';
    risikoSumber = 'ISPN';
  }
  return { rri, krim, ispn, risikoBadge, risikoDetail, risikoSumber };
}
// v2.75 — teks form consent (lembar persetujuan) SATU SUMBER:
// yang dibaca klien di modal sebelum tanda tangan persis yang
// tercetak di dokumen Lembar Persetujuan (Fayhsa 22 Des 2026:
// "sebelum klien ttd tunjukkan dulu form consentnya baru ttd
// dia"). Server mengirimnya lewat GET /api/asesmen/definisi
// dan model dokumen memakai konstanta yang sama — tidak ada
// dua teks yang bisa drift.
const CONSENT_ASESMEN = {
  judul: 'LEMBAR PERSETUJUAN (INFORMED CONSENT)',
  pembukaIdentitas: 'Saya yang bertanda tangan di bawah ini:',
  pembuka: 'Setelah mendapatkan informasi dari petugas asesmen terkait tujuan '
    + 'pelaksanaan asesmen risiko residivisme dan kebutuhan kriminogenik, dengan ini '
    + 'saya menyatakan bersedia untuk:',
  items: [
    'Diwawancarai sebagai subjek asesmen risiko residivisme dan kebutuhan kriminogenik;',
    'Memberikan informasi yang sebenar-benarnya, baik selama proses wawancara ataupun saat dibutuhkan wawancara ulang/tambahan setelahnya;',
    'Bersikap kooperatif selama proses wawancara hingga selesai;',
    'Menjalankan program pembinaan dan/atau program pembimbingan yang direkomendasikan kepada saya berdasarkan hasil asesmen.',
  ],
  penutup: 'Pernyataan ini saya tandatangani dalam keadaan sadar dan tidak '
    + 'ada paksaan dari pihak manapun.',
};
module.exports = {
  RRI_A, RRI_B, RRI_C, RRI_D, KRIM_GROUPS, KRIM_B1, KRIM_B2,
  ISPN_DIMS, ISPN_TINDAK_PIDANA, RRI_KATEGORI, KRIM_TOTAL_KATEGORI,
  CONSENT_ASESMEN,
  hitungAsesmen,
};
