export type QuestionType =
  | 'choice'
  | 'true_false'
  | 'drag_match'
  | 'numeric_input'
  | 'slider_predict';

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

export interface SliderConfig {
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  targetValue: number;
  unit: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  cognitive: string;
  visual: string;
  prompt: string;
  options?: string[];
  answerIndex?: number;
  answerBool?: boolean;
  unit?: string;
  acceptedAnswers?: string[];
  pairs?: MatchPair[];
  sliderConfig?: SliderConfig;
  hints: [string, string];
  explanation: string;
}

export interface LevelConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  biome: 'valley' | 'coast' | 'forest' | 'observatory';
  learningGoal: string;
  introNote: string;
  questions: Question[];
}

export interface BadgeConfig {
  id: string;
  icon: string;
  title: string;
  desc: string;
}

export const GAME_CONFIG = {
  schoolName: 'SMP Negeri 10 Jember',
  subject: 'IPA · Kelas 8 (Fase D)',
  topic: 'Getaran, Gelombang, Cahaya & Alat Optik',
  pdfTopicSlug: 'Getaran_dan_Gelombang',
  estimatedDuration: '± 120 menit',
  guideName: 'Umoy Soesy',
  guidePhoto: '/assets/aistudio/Getaran_63e1f37b.webp',
  backsoundUrl: '/assets/aistudio/Mariah_Carey_-_Hero_Karaoke_Lower_Key_971f3596.mp3',

  maxLives: 3,
  passThresholdPercent: 60,
  pointsBase: 10,
  speedBonusRules: [
    { maxSeconds: 25, bonus: 5 },
    { maxSeconds: 45, bonus: 3 },
    { maxSeconds: 75, bonus: 1 },
  ],
  streakMultipliers: [
    { minStreak: 5, multiplier: 3 },
    { minStreak: 3, multiplier: 2 },
    { minStreak: 0, multiplier: 1 },
  ],
  leaderboardLimit: 5,
  storageKeyState: 'smpn10_jember_getaran_state_v1',
  storageKeyScores: 'smpn10_jember_getaran_scores_v1',

  badges: [
    {
      id: 'pemula',
      icon: '🌱',
      title: 'Penjelajah Pemula',
      desc: 'Menuntaskan Level 1 (Lembah Bandul).',
    },
    {
      id: 'streak5',
      icon: '🔥',
      title: 'Kombo Api (Streak 5)',
      desc: 'Menjawab benar 5 soal berturut-turut.',
    },
    {
      id: 'sempurna',
      icon: '🛡️',
      title: 'Tanpa Salah',
      desc: 'Lulus 1 level penuh tanpa kehilangan nyawa.',
    },
    {
      id: 'tuntas',
      icon: '🏆',
      title: 'Ilmuwan Muda',
      desc: 'Menuntaskan seluruh 4 level petualangan.',
    },
    {
      id: 'kilat',
      icon: '⚡',
      title: 'Kilat Sains',
      desc: 'Meraih total skor minimal 350 poin.',
    },
  ] as BadgeConfig[],

  levels: [
    {
      id: 1,
      code: 'TP 4.1',
      name: 'Lembah Bandul',
      subtitle: 'Getaran, Frekuensi, Periode & Amplitudo',
      biome: 'valley',
      learningGoal: '4.1 Menganalisis besaran-besaran pada getaran (frekuensi dan periode).',
      introNote:
        'Di Lembah Bandul, ayunan pohon dan senar gitar bergetar di sekitar titik setimbang. Mari selidiki frekuensi (f) dan periode (T)!',
      questions: [
        {
          id: 'L1Q1',
          type: 'choice',
          cognitive: 'Memahami',
          visual: 'pendulum_motion',
          prompt:
            'Sebuah bandul ayunan taman berayun dari titik kiri (A), melewati titik setimbang (B), menuju titik kanan (C), lalu kembali ke B dan berhenti di A. Gerakan A → B → C → B → A tersebut disebut...',
          options: ['1 getaran penuh', '1/2 getaran', '2 getaran', '1 amplitudo'],
          answerIndex: 0,
          hints: [
            'Getaran penuh berarti benda bergerak bolak-balik kembali ke titik awal dengan arah gerak yang sama.',
            'Dari A ke C baru menempuh setengah siklus; perjalanan kembali C → B → A melengkapinya menjadi 1 siklus penuh.',
          ],
          explanation:
            'Satu getaran penuh adalah satu kali gerak bolak-balik lengkap (A → B → C → B → A). Jika hanya A → B → C, itu baru 1/2 getaran.',
        },
        {
          id: 'L1Q2',
          type: 'slider_predict',
          cognitive: 'Menerapkan',
          visual: 'pendulum_sim',
          sliderConfig: {
            label: 'Atur Amplitudo Simulasi (Jarak B ke A / B ke C)',
            min: 4,
            max: 12,
            step: 2,
            initial: 8,
            targetValue: 8,
            unit: 'cm',
          },
          prompt:
            'Gunakan penggeser simulasi di atas hingga Amplitudo (A) tepat bernilai 8 cm! Jika jarak titik setimbang (B) ke simpangan terjauh (A) adalah 8 cm, berapakah jarak total lintasan lurus dari titik A ke titik C?',
          options: ['4 cm', '8 cm', '16 cm', '32 cm'],
          answerIndex: 2,
          hints: [
            'Amplitudo adalah simpangan terjauh yang diukur dari titik setimbang (tengah B).',
            'Jarak A ke C terdiri atas dua kali simpangan: dari A ke B ditambah dari B ke C.',
          ],
          explanation:
            'Amplitudo (A) adalah jarak dari titik setimbang B ke A (8 cm). Karena simetris, jarak B ke C juga 8 cm, sehingga jarak A ke C = 2 × 8 cm = 16 cm.',
        },
        {
          id: 'L1Q3',
          type: 'numeric_input',
          cognitive: 'Menerapkan',
          visual: 'guitar_string',
          prompt:
            'Senar gitar dipetik sehingga bergetar sebanyak 120 kali dalam waktu 4 sekon. Hitunglah frekuensi getaran senar gitar tersebut!',
          unit: 'Hz',
          acceptedAnswers: ['30', '30.0', '30,0'],
          hints: [
            'Frekuensi (f) menyatakan banyaknya getaran yang terjadi setiap 1 sekon.',
            'Gunakan rumus f = n / t, dengan n = 120 getaran dan t = 4 sekon.',
          ],
          explanation:
            'Frekuensi dihitung dengan f = n / t = 120 / 4 = 30 Hz. Artinya senar gitar bergetar 30 kali setiap detiknya.',
        },
        {
          id: 'L1Q4',
          type: 'numeric_input',
          cognitive: 'Menerapkan',
          visual: 'swing_park',
          prompt:
            'Sebuah ayunan di halaman sekolah bergetar dengan frekuensi 0,5 Hz. Berapakah periode getaran ayunan tersebut?',
          unit: 'sekon',
          acceptedAnswers: ['2', '2.0', '2,0'],
          hints: [
            'Periode (T) adalah waktu yang dibutuhkan untuk melakukan 1 getaran penuh.',
            'Hubungan periode dan frekuensi adalah T = 1 / f.',
          ],
          explanation:
            'Periode T = 1 / f = 1 / 0,5 = 2 sekon. Dalam 1 detik ayunan baru menempuh setengah getaran, sehingga perlu 2 sekon untuk 1 getaran penuh.',
        },
        {
          id: 'L1Q5',
          type: 'true_false',
          cognitive: 'Memahami',
          visual: 'pendulum_mass',
          prompt:
            'Pernyataan: Jika massa bola pada bandul diganti menjadi dua kali lebih berat (sementara panjang tali tetap sama), maka periode ayunan bandul akan menjadi dua kali lebih lambat.',
          answerBool: false,
          hints: [
            'Ingat hasil percobaan bandul sederhana: besaran apa saja yang memengaruhi waktu ayunan?',
            'Periode bandul sederhana hanya dipengaruhi oleh panjang tali (L) dan percepatan gravitasi (g).',
          ],
          explanation:
            'SALAH. Pada bandul sederhana, periode ayunan tidak bergantung pada massa beban. Mengubah panjang tali barulah yang mengubah periode ayunan.',
        },
        {
          id: 'L1Q6',
          type: 'drag_match',
          cognitive: 'Mengingat',
          visual: 'wave_terms',
          prompt:
            'Pasangkan besaran getaran di sebelah kiri dengan arti dan satuannya yang tepat di sebelah kanan!',
          pairs: [
            { id: 'p1', left: 'Frekuensi (f)', right: 'Banyak getaran per detik (Hertz / Hz)' },
            { id: 'p2', left: 'Periode (T)', right: 'Waktu untuk 1 getaran penuh (sekon)' },
            { id: 'p3', left: 'Amplitudo (A)', right: 'Simpangan terjauh dari titik setimbang (cm)' },
            { id: 'p4', left: 'Titik Setimbang', right: 'Posisi diam benda saat tidak digetarkan' },
          ],
          hints: [
            'Perhatikan satuannya: Hertz untuk jumlah per detik, sedangkan sekon untuk satuan waktu.',
            'Amplitudo selalu berkaitan dengan jarak simpangan terjauh dari posisi tengah.',
          ],
          explanation:
            'Frekuensi (Hz) = n/t, Periode (s) = t/n, Amplitudo = simpangan terjauh, dan titik setimbang adalah posisi tengah saat diam.',
        },
      ],
    },
    {
      id: 2,
      code: 'TP 4.2',
      name: 'Pantai Gelombang',
      subtitle: 'Gelombang sebagai Getaran yang Merambat',
      biome: 'coast',
      learningGoal: '4.2 Menjelaskan konsep gelombang sebagai getaran yang merambat.',
      introNote:
        'Di Pantai Gelombang, ombak beriak menuju tepian. Apakah air laut ikut berpindah bersama ombak, atau hanya energinya yang merambat?',
      questions: [
        {
          id: 'L2Q1',
          type: 'true_false',
          cognitive: 'Memahami',
          visual: 'boat_wave',
          prompt:
            'Pernyataan: Ketika gelombang air laut merambat menuju pantai, perahu mainan yang mengapung akan bergerak naik-turun di tempat karena gelombang merambatkan energi tanpa memindahkan medium air secara permanen.',
          answerBool: true,
          hints: [
            'Bayangkan daun atau gabus di kolam yang dilempari batu: apakah daun langsung terbawa riak ke tepi?',
            'Partikel medium hanya bergetar di sekitar titik setimbangnya sambil meneruskan energi getaran.',
          ],
          explanation:
            'BENAR. Gelombang adalah getaran yang merambat membawa energi. Mediumnya (air) hanya bergetar naik-turun di tempat dan tidak ikut berpindah permanen.',
        },
        {
          id: 'L2Q2',
          type: 'choice',
          cognitive: 'Menerapkan',
          visual: 'transverse_diagram',
          prompt:
            'Perhatikan diagram gelombang tali berikut! Sebuah gelombang transversal membentuk 2 bukit dan 2 lembah dalam jarak total 12 meter. Berapakah panjang satu gelombang (λ)?',
          options: ['6 meter', '3 meter', '12 meter', '24 meter'],
          answerIndex: 0,
          hints: [
            'Satu panjang gelombang (λ) transversal terdiri atas 1 bukit dan 1 lembah.',
            '2 bukit dan 2 lembah berarti terdapat 2 gelombang penuh dalam jarak 12 meter.',
          ],
          explanation:
            '1 gelombang = 1 bukit + 1 lembah. Karena ada 2 bukit dan 2 lembah, berarti n = 2 gelombang. Jadi λ = 12 m / 2 = 6 meter.',
        },
        {
          id: 'L2Q3',
          type: 'drag_match',
          cognitive: 'Memahami',
          visual: 'wave_types',
          prompt:
            'Pasangkan peristiwa gelombang sehari-hari berikut dengan jenis gelombang yang paling tepat!',
          pairs: [
            { id: 'w1', left: 'Tali digerakkan naik-turun', right: 'Transversal (arah getar tegak lurus rambat)' },
            { id: 'w2', left: 'Gelombang bunyi di udara', right: 'Longitudinal (berupa rapatan & regangan)' },
            { id: 'w3', left: 'Cahaya Matahari ke Bumi', right: 'Elektromagnetik (merambat tanpa medium)' },
            { id: 'w4', left: 'Riak permukaan kolam', right: 'Mekanik (memerlukan medium air)' },
          ],
          hints: [
            'Gelombang bunyi dan slinki yang didorong-tarik arah getarnya sejajar arah rambat (longitudinal).',
            'Cahaya dapat melewati ruang hampa luar angkasa sehingga termasuk elektromagnetik.',
          ],
          explanation:
            'Tali adalah transversal, bunyi adalah longitudinal (rapatan-regangan), cahaya adalah elektromagnetik (tanpa medium), dan riak air adalah gelombang mekanik.',
        },
        {
          id: 'L2Q4',
          type: 'numeric_input',
          cognitive: 'Menerapkan',
          visual: 'lake_wave',
          prompt:
            'Gelombang di permukaan danau merambat dengan panjang gelombang (λ) 2 meter dan frekuensi (f) 4 Hz. Berapakah cepat rambat gelombang tersebut?',
          unit: 'm/s',
          acceptedAnswers: ['8', '8.0', '8,0'],
          hints: [
            'Cepat rambat gelombang (v) menghubungkan panjang gelombang (λ) dan frekuensi (f).',
            'Gunakan persamaan v = λ × f.',
          ],
          explanation: 'Cepat rambat gelombang dihitung dengan rumus v = λ × f = 2 m × 4 Hz = 8 m/s.',
        },
        {
          id: 'L2Q5',
          type: 'slider_predict',
          cognitive: 'Menerapkan',
          visual: 'rope_wave_sim',
          sliderConfig: {
            label: 'Ubah Frekuensi Tangan (f) dengan Cepat Rambat Tetap v = 12 m/s',
            min: 2,
            max: 6,
            step: 1,
            initial: 3,
            targetValue: 6,
            unit: 'Hz',
          },
          prompt:
            'Geser frekuensi menjadi 6 Hz! Pada tali dengan cepat rambat tetap v = 12 m/s, jika frekuensi dinaikkan dari 3 Hz menjadi 6 Hz, bagaimana perubahan panjang gelombangnya (λ)?',
          options: [
            'Berkurang menjadi setengahnya (dari 4 m menjadi 2 m)',
            'Ikut membesar dua kali lipat (menjadi 8 m)',
            'Tetap 4 m karena menggunakan tali yang sama',
            'Menjadi nol meter karena bergetar terlalu cepat',
          ],
          answerIndex: 0,
          hints: [
            'Perhatikan hubungan v = λ × f. Jika nilai v tetap 12 m/s, maka λ = 12 / f.',
            'Saat f = 3 Hz, λ = 12/3 = 4 m. Coba hitung λ saat f = 6 Hz!',
          ],
          explanation:
            'Pada cepat rambat tetap (v = 12 m/s), λ = v / f. Ketika frekuensi digandakan dari 3 Hz menjadi 6 Hz, panjang gelombang menyusut setengahnya dari 4 m menjadi 2 m.',
        },
        {
          id: 'L2Q6',
          type: 'choice',
          cognitive: 'Memahami',
          visual: 'space_sound',
          prompt:
            'Mengapa astronot di ruang hampa luar angkasa tidak dapat mendengar langsung suara benturan meteor tanpa alat komunikasi radio?',
          options: [
            'Bunyi termasuk gelombang mekanik yang membutuhkan medium partikel untuk merambat',
            'Bunyi merambat terlalu lambat di luar angkasa sehingga tidak terdengar',
            'Gelombang bunyi hanya merambat tegak lurus ke bawah',
            'Cahaya bintang menghalangi perambatan gelombang bunyi',
          ],
          answerIndex: 0,
          hints: [
            'Ruang hampa luar angkasa hampir tidak memiliki molekul udara atau gas.',
            'Bedakan sifat gelombang mekanik (butuh medium) dengan gelombang radio/elektromagnetik.',
          ],
          explanation:
            'Bunyi adalah gelombang mekanik yang merambat melalui getaran partikel medium (seperti udara). Di ruang hampa tidak ada medium penghantar getaran bunyi.',
        },
      ],
    },
    {
      id: 3,
      code: 'TP 4.3',
      name: 'Hutan Prisma & Cermin',
      subtitle: 'Sifat Cahaya: Pemantulan & Pembiasan',
      biome: 'forest',
      learningGoal: '4.3 Menyelidiki sifat-sifat cahaya (pemantulan dan pembiasan).',
      introNote:
        'Di balik kanopi Hutan Prisma, berkas cahaya matahari memantul di cermin embun dan membelok saat masuk ke sungai jernih!',
      questions: [
        {
          id: 'L3Q1',
          type: 'choice',
          cognitive: 'Menerapkan',
          visual: 'mirror_angle',
          prompt:
            'Seberkas sinar laser mengenai cermin datar dengan membentuk sudut 30° terhadap permukaan cermin (lihat gambar). Berapakah besar sudut pantul (r) yang diukur terhadap garis normal (N)?',
          options: ['60°', '30°', '90°', '120°'],
          answerIndex: 0,
          hints: [
            'Hati-hati! Sudut datang dan sudut pantul selalu diukur terhadap GARIS NORMAL (N), bukan permukaan cermin.',
            'Garis normal tegak lurus (90°) terhadap cermin, maka sudut datang i = 90° - 30°.',
          ],
          explanation:
            'Sudut datang (i) diukur dari garis normal: i = 90° - 30° = 60°. Menurut hukum pemantulan, sudut pantul (r) sama dengan sudut datang (i), jadi r = 60°.',
        },
        {
          id: 'L3Q2',
          type: 'slider_predict',
          cognitive: 'Memahami',
          visual: 'refraction_sim',
          sliderConfig: {
            label: 'Atur Sudut Datang (i) Sinar dari Udara menuju Air',
            min: 15,
            max: 60,
            step: 15,
            initial: 30,
            targetValue: 45,
            unit: '°',
          },
          prompt:
            'Arahkan sudut datang sinar senter dari udara ke air menjadi 45°! Ketika sinar memasuki air yang lebih rapat secara optik daripada udara, bagaimanakah arah pembiasannya?',
          options: [
            'Membelok mendekati garis normal (sudut bias < 45°) karena kelajuan cahaya melambat di air',
            'Membelok menjauhi garis normal (sudut bias > 45°) karena air lebih berat',
            'Diteruskan lurus tepat 45° tanpa membelok sedikit pun',
            'Dipantulkan seluruhnya ke udara tanpa menembus permukaan air',
          ],
          answerIndex: 0,
          hints: [
            'Air memiliki kerapatan optik lebih tinggi daripada udara, sehingga laju cahaya berkurang.',
            'Aturan pembiasan: cahaya dari medium kurang rapat ke lebih rapat dibiaskan MENDEKATI garis normal.',
          ],
          explanation:
            'Saat cahaya berpindah dari udara (kurang rapat) ke air (lebih rapat), laju cahaya melambat sehingga sinar dibelokkan mendekati garis normal (sudut bias < sudut datang).',
        },
        {
          id: 'L3Q3',
          type: 'true_false',
          cognitive: 'Memahami',
          visual: 'pencil_glass',
          prompt:
            'Pernyataan: Pensil yang dicelupkan miring ke dalam gelas berisi air jernih tampak patah atau bengkok akibat peristiwa pemantulan teratur pada permukaan air.',
          answerBool: false,
          hints: [
            'Sinar cahaya dari bagian pensil di dalam air keluar menembus batas air-udara menuju mata kita.',
            'Peristiwa pembelokan cahaya akibat perbedaan medium disebut pembiasan (refraksi).',
          ],
          explanation:
            'SALAH. Pensil tampak patah dan dasar kolam tampak lebih dangkal merupakan contoh nyata PEMBIASAN cahaya (refraksi) dari air menuju udara, bukan pemantulan.',
        },
        {
          id: 'L3Q4',
          type: 'drag_match',
          cognitive: 'Memahami',
          visual: 'mirrors_daily',
          prompt:
            'Pasangkan jenis cermin atau pemantulan di sebelah kiri dengan penerapan dan sifatnya yang sesuai!',
          pairs: [
            { id: 'm1', left: 'Cermin Cembung', right: 'Kaca spion (bayangan maya, tegak, diperkecil)' },
            { id: 'm2', left: 'Cermin Cekung', right: 'Reflektor senter (mengumpulkan berkas sinar)' },
            { id: 'm3', left: 'Cermin Datar', right: 'Cermin rias (bayangan maya, tegak, sama besar)' },
            { id: 'm4', left: 'Pemantulan Baur', right: 'Pantulan di dinding kasar agar ruang terang merata' },
          ],
          hints: [
            'Kaca spion kendaraan perlu menangkap sudut pandang luas dengan bayangan diperkecil.',
            'Cermin cekung bersifat konvergen (mengumpulkan sinar), cocok untuk lampu senter.',
          ],
          explanation:
            'Cermin cembung (spion) menyebarkan sinar agar sudut pandang luas; cermin cekung (reflektor) mengumpulkan sinar; cermin datar sama besar; pemantulan baur terjadi di permukaan kasar.',
        },
        {
          id: 'L3Q5',
          type: 'numeric_input',
          cognitive: 'Menerapkan',
          visual: 'flat_mirror_dist',
          prompt:
            'Kamu berdiri tepat 1,5 meter di depan sebuah cermin datar besar. Berapakah jarak antara dirimu dengan bayanganmu di dalam cermin?',
          unit: 'meter',
          acceptedAnswers: ['3', '3.0', '3,0'],
          hints: [
            'Pada cermin datar, jarak bayangan ke cermin selalu sama dengan jarak benda ke cermin.',
            'Yang ditanyakan adalah jarak dari DIRIMU ke BAYANGANMU (1,5 m + 1,5 m).',
          ],
          explanation:
            'Jarak bayangan di belakang cermin = jarak benda ke cermin = 1,5 m. Jadi jarak antara kamu dan bayanganmu adalah 1,5 m + 1,5 m = 3 meter.',
        },
        {
          id: 'L3Q6',
          type: 'choice',
          cognitive: 'Mengingat',
          visual: 'concave_flash',
          prompt:
            'Mengapa cermin cekung dipilih sebagai reflektor di bagian belakang lampu senter atau lampu utama mobil?',
          options: [
            'Bersifat konvergen (mengumpulkan dan memfokuskan berkas sinar)',
            'Bersifat divergen (menyebarkan cahaya ke belakang lampu)',
            'Menyerap sebagian besar panas dan cahaya lampu',
            'Membiaskan cahaya agar membentuk pelangi',
          ],
          answerIndex: 0,
          hints: [
            'Lampu senter membutuhkan sorot sinar yang terarah dan terkumpul jauh ke depan.',
            'Istilah ilmiah untuk sifat mengumpulkan sinar adalah konvergen.',
          ],
          explanation:
            'Cermin cekung bersifat konvergen (mengumpulkan sinar). Bila sumber cahaya diletakkan di titik fokusnya, sinar pantul menjadi sejajar dan terang terarah.',
        },
      ],
    },
    {
      id: 4,
      code: 'TP 4.4',
      name: 'Menara Observatorium',
      subtitle: 'Cara Kerja Alat Optik Sederhana',
      biome: 'observatory',
      learningGoal: '4.4 Menjelaskan cara kerja alat optik sederhana.',
      introNote:
        'Puncak petualangan! Di Menara Observatorium, kita membongkar cara kerja mata, lup, mikroskop, kamera, dan periskop.',
      questions: [
        {
          id: 'L4Q1',
          type: 'choice',
          cognitive: 'Memahami',
          visual: 'human_eye',
          prompt:
            'Pada mata manusia yang normal, kornea dan lensa mata memfokuskan cahaya agar jatuh tepat di retina. Bagaimanakah sifat bayangan optis yang terbentuk di permukaan retina?',
          options: [
            'Nyata, terbalik, dan diperkecil',
            'Maya, tegak, dan diperkecil',
            'Nyata, tegak, dan sama besar',
            'Maya, terbalik, dan diperbesar',
          ],
          answerIndex: 0,
          hints: [
            'Retina berfungsi seperti layar penangkap gambar, jadi bayangan harus bersifat nyata.',
            'Lensa mata adalah lensa cembung; bayangan yang ditangkap layar selalu terbalik lalu ditafsirkan tegak oleh otak.',
          ],
          explanation:
            'Lensa mata (cembung) membentuk bayangan nyata, terbalik, dan diperkecil tepat di retina. Saraf optik kemudian meneruskan sinyal ke otak sehingga kita melihat benda tegak.',
        },
        {
          id: 'L4Q2',
          type: 'slider_predict',
          cognitive: 'Menerapkan',
          visual: 'eye_correction_sim',
          sliderConfig: {
            label: 'Uji Kekuatan Lensa Kacamata (Dioptri) pada Mata Miopi',
            min: -3,
            max: 3,
            step: 1,
            initial: 0,
            targetValue: -2,
            unit: 'D',
          },
          prompt:
            'Geser lensa kacamata hingga fokus jatuh tepat di retina (uji nilai negatif -2 D)! Penderita miopi (rabun jauh) bayangannya jatuh di depan retina. Lensa apakah yang digunakan untuk menolongnya?',
          options: [
            'Lensa cekung (negatif / divergen) agar sinar sedikit disebarkan sebelum masuk mata',
            'Lensa cembung (positif / konvergen) agar sinar berkumpul lebih cepat',
            'Cermin datar agar cahaya dipantulkan kembali',
            'Kaca jendela datar tanpa kelengkungan',
          ],
          answerIndex: 0,
          hints: [
            'Pada miopi, fokus jatuh terlalu cepat di depan retina sehingga perlu digeser mundur ke belakang.',
            'Lensa cekung (bertanda negatif) bersifat menyebarkan sinar (divergen) untuk memundurkan titik fokus.',
          ],
          explanation:
            'Miopi (rabun jauh) ditolong menggunakan lensa cekung (negatif) yang bersifat divergen, sehingga titik fokus bergeser mundur tepat ke retina.',
        },
        {
          id: 'L4Q3',
          type: 'true_false',
          cognitive: 'Memahami',
          visual: 'lup_bug',
          prompt:
            'Pernyataan: Saat menggunakan lup (kaca pembesar) untuk mengamati semut kecil, semut harus diletakkan di antara titik fokus (F) dan pusat lensa cembung agar menghasilkan bayangan maya, tegak, dan diperbesar.',
          answerBool: true,
          hints: [
            'Saat membaca dengan lup, kamu melihat bayangan tegak langsung melalui lensa.',
            'Pada lensa cembung, bayangan maya-tegak-diperbesar hanya terjadi jika benda berada di ruang I (jarak benda < jarak fokus).',
          ],
          explanation:
            'BENAR. Lup memakai satu lensa cembung. Dengan meletakkan benda di antara O dan F (s < f), mata melihat bayangan maya, tegak, dan diperbesar.',
        },
        {
          id: 'L4Q4',
          type: 'drag_match',
          cognitive: 'Memahami',
          visual: 'optical_tools',
          prompt:
            'Pasangkan alat optik atau bagiannya di sebelah kiri dengan prinsip kerjanya yang tepat!',
          pairs: [
            { id: 'o1', left: 'Periskop Kapal Selam', right: '2 cermin datar 45° (memantulkan cahaya)' },
            { id: 'o2', left: 'Mikroskop', right: '2 lensa cembung (lensa objektif & okuler)' },
            { id: 'o3', left: 'Diafragma Kamera', right: 'Mengatur banyaknya cahaya masuk (seperti iris)' },
            { id: 'o4', left: 'Kacamata Hipermetropi', right: 'Lensa cembung untuk bayangan di belakang retina' },
          ],
          hints: [
            'Periskop bekerja berdasarkan pemantulan cahaya menggunakan dua cermin datar.',
            'Mikroskop menggunakan dua lensa cembung untuk perbesaran bertingkat.',
          ],
          explanation:
            'Periskop memakai 2 cermin datar 45°, mikroskop memakai lensa objektif & okuler cembung, diafragma kamera analog dengan iris mata, dan hipermetropi memakai lensa cembung.',
        },
        {
          id: 'L4Q5',
          type: 'choice',
          cognitive: 'Menerapkan',
          visual: 'periscope_angle',
          prompt:
            'Siswa SMPN 10 Jember membuat periskop sederhana dari kardus dan dua cermin datar. Berapakah sudut kemiringan pemasangan cermin terhadap dinding tabung agar dapat melihat benda di balik tembok?',
          options: ['45°', '30°', '90°', '180°'],
          answerIndex: 0,
          hints: [
            'Cahaya datang mendatar harus dibelokkan tepat tegak lurus (90°) turun ke bawah tabung.',
            'Agar sudut datang + sudut pantul = 90°, maka sudut masing-masing adalah 45°.',
          ],
          explanation:
            'Cermin dipasang miring 45° sehingga sinar datang mendatar mengenai cermin dengan sudut datang 45° dan dipantulkan 45° (total belokan 90° turun ke cermin bawah).',
        },
        {
          id: 'L4Q6',
          type: 'numeric_input',
          cognitive: 'Menerapkan',
          visual: 'microscope_zoom',
          prompt:
            'Sebuah mikroskop memiliki lensa objektif dengan perbesaran 10 kali dan lensa okuler dengan perbesaran 5 kali. Berapakah perbesaran total bayangan yang diamati?',
          unit: 'kali',
          acceptedAnswers: ['50', '50x', '50 kali'],
          hints: [
            'Bayangan dari lensa objektif diperbesar lagi oleh lensa okuler secara berantai.',
            'Perbesaran total mikroskop = perbesaran objektif × perbesaran okuler.',
          ],
          explanation:
            'Perbesaran total mikroskop adalah hasil perkalian kedua lensa: M_total = M_obj × M_ok = 10 × 5 = 50 kali (bukan dijumlahkan 10 + 5).',
        },
      ],
    },
  ] as LevelConfig[],
};
