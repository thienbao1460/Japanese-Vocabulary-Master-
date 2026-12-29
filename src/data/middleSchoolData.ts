import { ThcsGrade } from '../types';

export interface ThcsVocab {
  jp: string;
  reading: string;
  romaji: string;
  vi: string;
}

export interface ThcsGrammar {
  pattern: string;
  meaning: string;
  explanation: string;
  exampleJp: string;
  exampleVi: string;
}

export interface ThcsDialogueLine {
  speaker: string;
  jp: string;
  reading: string;
  vi: string;
}

export interface ThcsQuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ThcsLesson {
  id: string;
  grade: ThcsGrade;
  lessonNo: number;
  title: string;
  jpTitle: string;
  objective: string;
  vocab: ThcsVocab[];
  grammar: ThcsGrammar[];
  dialogue: ThcsDialogueLine[];
  quiz: ThcsQuizItem[];
}

export const THCS_GRADE_META: Record<ThcsGrade, { label: string; subtitle: string; levelHint: string }> = {
  6: {
    label: 'Lớp 6',
    subtitle: 'Làm quen Hiragana, chào hỏi, đồ dùng học tập, số đếm và gia đình',
    levelHint: 'Nhập môn – Tiền N5',
  },
  7: {
    label: 'Lớp 7',
    subtitle: 'Sinh hoạt hằng ngày, trường học, sở thích và thời tiết bốn mùa',
    levelHint: 'Cơ bản – N5',
  },
  8: {
    label: 'Lớp 8',
    subtitle: 'Địa điểm, chỉ đường, mua sắm, ẩm thực và sức khỏe đời sống',
    levelHint: 'N5 mở rộng',
  },
  9: {
    label: 'Lớp 9',
    subtitle: 'Ước mơ nghề nghiệp, kỷ niệm (thể た), so sánh và ôn tập giao tiếp THCS',
    levelHint: 'Chuyển tiếp N5 → N4',
  },
};

export const THCS_LESSONS: ThcsLesson[] = [
  // ===================== LỚP 6 =====================
  {
    id: 'thcs_6_b1',
    grade: 6,
    lessonNo: 1,
    title: 'Chào hỏi & Giới thiệu bản thân',
    jpTitle: 'あいさつと じこしょうかい',
    objective: 'Biết chào hỏi theo buổi trong ngày và tự giới thiệu tên, quốc tịch, học sinh lớp 6.',
    vocab: [
      { jp: 'おはよう ございます', reading: 'おはよう ございます', romaji: 'ohayou gozaimasu', vi: 'Chào buổi sáng (lịch sự)' },
      { jp: 'こんにちは', reading: 'こんにちは', romaji: 'konnichiwa', vi: 'Xin chào / Chào buổi trưa' },
      { jp: 'こんばんは', reading: 'こんばんは', romaji: 'konbanwa', vi: 'Chào buổi tối' },
      { jp: '私', reading: 'わたし', romaji: 'watashi', vi: 'Tôi / Em' },
      { jp: '学生', reading: 'がくせい', romaji: 'gakusei', vi: 'Học sinh' },
      { jp: '先生', reading: 'せんせい', romaji: 'sensei', vi: 'Thầy / Cô giáo' },
      { jp: 'ベトナム人', reading: 'ベトナムじん', romaji: 'Betonamu-jin', vi: 'Người Việt Nam' },
    ],
    grammar: [
      {
        pattern: 'N1 は N2 です。',
        meaning: 'N1 là N2 (khẳng định lịch sự).',
        explanation: 'Trợ từ chủ đề viết là は nhưng đọc là "wa". Kết thúc câu lịch sự bằng です.',
        exampleJp: '私は ベトナム人です。',
        exampleVi: 'Em là người Việt Nam.',
      },
      {
        pattern: 'はじめまして。〜から 来ました。',
        meaning: 'Rất vui được gặp. Tôi đến từ...',
        explanation: 'Dùng ở đầu phần tự giới thiệu khi mới gặp lần đầu.',
        exampleJp: 'はじめまして。ハノイから 来ました。',
        exampleVi: 'Rất vui được gặp. Em đến từ Hà Nội.',
      },
    ],
    dialogue: [
      { speaker: 'Lan', jp: 'おはようございます。私は ランです。', reading: 'おはようございます。わたしは ランです。', vi: 'Chào buổi sáng. Mình là Lan.' },
      { speaker: 'Sato', jp: 'こんにちは。サトウです。どうぞ よろしく おねがいします。', reading: 'こんにちは。サトウです。どうぞ よろしく おねがいします。', vi: 'Xin chào. Mình là Sato. Rất mong được giúp đỡ.' },
      { speaker: 'Lan', jp: 'こちらこそ よろしく おねがいします。', reading: 'こちらこそ よろしく おねがいします。', vi: 'Mình cũng rất mong được bạn giúp đỡ.' },
    ],
    quiz: [
      {
        question: 'Khi chào thầy cô vào buổi sáng, câu nào lịch sự và đúng nhất?',
        options: ['こんばんは', 'おはようございます', 'さようなら', 'おやすみなさい'],
        correctIndex: 1,
        explanation: 'おはようございます là lời chào buổi sáng lịch sự.',
      },
      {
        question: 'Trợ từ は trong câu 私は学生です đọc là gì?',
        options: ['ha', 'ba', 'wa', 'pa'],
        correctIndex: 2,
        explanation: 'Khi làm trợ từ chủ đề, は luôn đọc là "wa".',
      },
    ],
  },
  {
    id: 'thcs_6_b2',
    grade: 6,
    lessonNo: 2,
    title: 'Đồ dùng trong lớp học',
    jpTitle: 'きょうしつの もの',
    objective: 'Gọi tên đồ dùng học tập và hỏi đáp đồ vật bằng これ / それ / あれ.',
    vocab: [
      { jp: '本', reading: 'ほん', romaji: 'hon', vi: 'Quyển sách' },
      { jp: 'ノート', reading: 'ノート', romaji: 'nooto', vi: 'Quyển vở' },
      { jp: '鉛筆', reading: 'えんぴつ', romaji: 'enpitsu', vi: 'Bút chì' },
      { jp: '消しゴム', reading: 'けしゴム', romaji: 'keshigomu', vi: 'Cục tẩy' },
      { jp: '机', reading: 'つくえ', romaji: 'tsukue', vi: 'Cái bàn' },
      { jp: 'いす', reading: 'いす', romaji: 'isu', vi: 'Cái ghế' },
    ],
    grammar: [
      {
        pattern: 'これは N です。/ それは なんですか。',
        meaning: 'Đây là N. / Đó là cái gì?',
        explanation: 'これ chỉ vật gần người nói, それ gần người nghe, あれ xa cả hai.',
        exampleJp: 'これは 私の ノートです。',
        exampleVi: 'Đây là quyển vở của em.',
      },
      {
        pattern: 'N1 の N2',
        meaning: 'N2 của N1 (sở hữu).',
        explanation: 'Dùng trợ từ の để nối chủ sở hữu với đồ vật.',
        exampleJp: '先生の 本です。',
        exampleVi: 'Đó là sách của thầy/cô giáo.',
      },
    ],
    dialogue: [
      { speaker: 'Minh', jp: 'それは なんですか。', reading: 'それは なんですか。', vi: 'Cái đó là cái gì vậy?' },
      { speaker: 'Yuki', jp: 'これは にほんごの 本です。', reading: 'これは にほんごの ほんです。', vi: 'Đây là sách tiếng Nhật.' },
      { speaker: 'Minh', jp: 'えんぴつも ありますか。', reading: 'えんぴつも ありますか。', vi: 'Bạn có bút chì nữa không?' },
    ],
    quiz: [
      {
        question: 'Từ nào có nghĩa là "cục tẩy"?',
        options: ['えんぴつ', 'けしゴム', 'つくえ', 'ノート'],
        correctIndex: 1,
        explanation: 'けしゴム (keshigomu) nghĩa là cục tẩy.',
      },
      {
        question: 'Chọn từ chỉ vật ở GẦN người nói:',
        options: ['これ', 'それ', 'あれ', 'どれ'],
        correctIndex: 0,
        explanation: 'これ dùng cho đồ vật ở gần người nói.',
      },
    ],
  },
  {
    id: 'thcs_6_b3',
    grade: 6,
    lessonNo: 3,
    title: 'Số đếm, Tuổi & Thời gian',
    jpTitle: 'かず・ねんれい・じかん',
    objective: 'Biết nói tuổi, hỏi giờ và đọc các con số cơ bản từ 1 đến 12.',
    vocab: [
      { jp: '一', reading: 'いち', romaji: 'ichi', vi: 'Số 1' },
      { jp: '十', reading: 'じゅう', romaji: 'juu', vi: 'Số 10' },
      { jp: '〜歳', reading: '〜さい', romaji: '~sai', vi: '...tuổi' },
      { jp: '今', reading: 'いま', romaji: 'ima', vi: 'Bây giờ' },
      { jp: '何時', reading: 'なんじ', romaji: 'nanji', vi: 'Mấy giờ' },
      { jp: '半', reading: 'はん', romaji: 'han', vi: 'Rưỡi (30 phút)' },
    ],
    grammar: [
      {
        pattern: '今 何時ですか。→ 〜時 〜分です。',
        meaning: 'Bây giờ là mấy giờ? → ...giờ ...phút.',
        explanation: 'Lưu ý các giờ đọc đặc biệt: 4時 (よじ), 7時 (しちじ), 9時 (くじ).',
        exampleJp: '今 七時半です。',
        exampleVi: 'Bây giờ là 7 giờ rưỡi.',
      },
    ],
    dialogue: [
      { speaker: 'Nam', jp: '今 何時ですか。', reading: 'いま なんじですか。', vi: 'Bây giờ là mấy giờ rồi?' },
      { speaker: 'Hoa', jp: '八時です。', reading: 'はちじです。', vi: 'Là 8 giờ.' },
      { speaker: 'Nam', jp: 'ありがとう ございます。', reading: 'ありがとう ございます。', vi: 'Cảm ơn bạn nhiều.' },
    ],
    quiz: [
      {
        question: '4 giờ trong tiếng Nhật đọc là gì?',
        options: ['よんじ', 'よじ', 'しじ', 'いちじ'],
        correctIndex: 1,
        explanation: '4 giờ đọc đặc biệt là よじ (yoji), không phải よんじ.',
      },
      {
        question: 'Từ nào có nghĩa là "bây giờ"?',
        options: ['いま', 'はん', 'なんじ', 'さい'],
        correctIndex: 0,
        explanation: 'いま (ima) nghĩa là bây giờ.',
      },
    ],
  },
  {
    id: 'thcs_6_b4',
    grade: 6,
    lessonNo: 4,
    title: 'Gia đình của em',
    jpTitle: 'わたしの かぞく',
    objective: 'Giới thiệu các thành viên trong gia đình bằng cách gọi đúng (khi nói về gia đình mình).',
    vocab: [
      { jp: '家族', reading: 'かぞく', romaji: 'kazoku', vi: 'Gia đình' },
      { jp: '父', reading: 'ちち', romaji: 'chichi', vi: 'Bố (của mình)' },
      { jp: '母', reading: 'はは', romaji: 'haha', vi: 'Mẹ (của mình)' },
      { jp: '兄', reading: 'あに', romaji: 'ani', vi: 'Anh trai (của mình)' },
      { jp: '姉', reading: 'あね', romaji: 'ane', vi: 'Chị gái (của mình)' },
      { jp: '弟', reading: 'おとうと', romaji: 'otouto', vi: 'Em trai' },
      { jp: '妹', reading: 'いもうと', romaji: 'imouto', vi: 'Em gái' },
    ],
    grammar: [
      {
        pattern: 'かぞくは 〜人です。',
        meaning: 'Gia đình em có ... người.',
        explanation: '1 người: ひとり, 2 người: ふたり, 3 người: さんにん, 4 người: よにん.',
        exampleJp: '私の 家族は 四人です。',
        exampleVi: 'Gia đình em có 4 người.',
      },
    ],
    dialogue: [
      { speaker: 'A', jp: 'かぞくは なんにんですか。', reading: 'かぞくは なんにんですか。', vi: 'Gia đình bạn có mấy người?' },
      { speaker: 'B', jp: 'よにんです。ちちと ははと あねと わたしです。', reading: 'よにんです。ちちと ははと あねと わたしです。', vi: '4 người. Bố, mẹ, chị gái và mình.' },
    ],
    quiz: [
      {
        question: 'Khi nói về "mẹ của mình", dùng từ nào?',
        options: ['おかあさん', 'はは', 'ちち', 'あね'],
        correctIndex: 1,
        explanation: 'はは dùng để gọi mẹ của chính mình khi nói chuyện với người ngoài.',
      },
      {
        question: '"4 người" đọc là gì?',
        options: ['よんにん', 'しにん', 'よにん', 'ふたり'],
        correctIndex: 2,
        explanation: '4 người đọc đặc biệt là よにん (yonin).',
      },
    ],
  },

  // ===================== LỚP 7 =====================
  {
    id: 'thcs_7_b1',
    grade: 7,
    lessonNo: 1,
    title: 'Hoạt động hằng ngày',
    jpTitle: 'まいにちの せいかつ',
    objective: 'Diễn tả thời gian thức dậy, đi học, ăn cơm, đi ngủ bằng động từ thể ます.',
    vocab: [
      { jp: '起きます', reading: 'おきます', romaji: 'okimasu', vi: 'Thức dậy' },
      { jp: '寝ます', reading: 'ねます', romaji: 'nemasu', vi: 'Đi ngủ' },
      { jp: '食べます', reading: 'たべます', romaji: 'tabemasu', vi: 'Ăn' },
      { jp: '飲みます', reading: 'のみます', romaji: 'nomimasu', vi: 'Uống' },
      { jp: '行きます', reading: 'いきます', romaji: 'ikimasu', vi: 'Đi' },
      { jp: '毎日', reading: 'まいにち', romaji: 'mainichi', vi: 'Mỗi ngày' },
    ],
    grammar: [
      {
        pattern: 'Thời gian + に + Vます。',
        meaning: 'Làm việc gì đó vào lúc mấy giờ.',
        explanation: 'Dùng trợ từ に sau mốc thời gian cụ thể (6時, 7時半, 月曜日).',
        exampleJp: '毎日 六時に 起きます。',
        exampleVi: 'Mỗi ngày em thức dậy lúc 6 giờ.',
      },
      {
        pattern: 'Tân ngữ + を + Vます。',
        meaning: 'Tác động lên đối tượng nào đó (ăn bánh, uống sữa...).',
        explanation: 'Trợ từ を đọc là "o", nối danh từ với động từ hành động.',
        exampleJp: '朝ごはんを 食べます。',
        exampleVi: 'Em ăn bữa sáng.',
      },
    ],
    dialogue: [
      { speaker: 'Khang', jp: 'まいあさ なんじに おきますか。', reading: 'まいあさ なんじに おきますか。', vi: 'Mỗi sáng bạn thức dậy lúc mấy giờ?' },
      { speaker: 'Miku', jp: 'ろくじはんに おきます。', reading: 'ろくじはんに おきます。', vi: 'Mình dậy lúc 6 giờ rưỡi.' },
    ],
    quiz: [
      {
        question: 'Điền trợ từ đúng: 私は 六時（　）起きます。',
        options: ['を', 'に', 'は', 'で'],
        correctIndex: 1,
        explanation: 'Sau mốc thời gian cụ thể (六時) dùng trợ từ に.',
      },
      {
        question: 'Động từ nào có nghĩa là "uống"?',
        options: ['たべます', 'のみます', 'おきます', 'ねます'],
        correctIndex: 1,
        explanation: 'のみます (nomimasu) có nghĩa là uống.',
      },
    ],
  },
  {
    id: 'thcs_7_b2',
    grade: 7,
    lessonNo: 2,
    title: 'Trường học & Môn học yêu thích',
    jpTitle: 'がっこうと すきな かもく',
    objective: 'Nói về các môn học ở cấp 2 và diễn tả môn học mình thích hoặc không thích.',
    vocab: [
      { jp: '学校', reading: 'がっこう', romaji: 'gakkou', vi: 'Trường học' },
      { jp: '数学', reading: 'すうがく', romaji: 'suugaku', vi: 'Môn Toán' },
      { jp: '英語', reading: 'えいご', romaji: 'eigo', vi: 'Tiếng Anh' },
      { jp: '日本語', reading: 'にほんご', romaji: 'nihongo', vi: 'Tiếng Nhật' },
      { jp: '好き', reading: 'すき', romaji: 'suki', vi: 'Thích' },
      { jp: '勉強します', reading: 'べんきょうします', romaji: 'benkyou shimasu', vi: 'Học tập' },
    ],
    grammar: [
      {
        pattern: 'N が 好きです。/ あまり 好きじゃありません。',
        meaning: 'Thích N / Không thích N lắm.',
        explanation: 'Với tính từ 好き (tính từ đuôi な), tân ngữ luôn đi với trợ từ が.',
        exampleJp: '私は 日本語が 好きです。',
        exampleVi: 'Em thích môn tiếng Nhật.',
      },
    ],
    dialogue: [
      { speaker: 'Vy', jp: 'どんな かもくが すきですか。', reading: 'どんな かもくが すきですか。', vi: 'Bạn thích môn học nào?' },
      { speaker: 'Ken', jp: 'すうがくと にほんごが すきです。', reading: 'すうがくと にほんごが すきです。', vi: 'Mình thích Toán và tiếng Nhật.' },
    ],
    quiz: [
      {
        question: 'Chọn trợ từ đúng: 私は えいご（　）すきです。',
        options: ['を', 'に', 'が', 'へ'],
        correctIndex: 2,
        explanation: 'Đi với 好きです (thích) luôn dùng trợ từ が.',
      },
    ],
  },
  {
    id: 'thcs_7_b3',
    grade: 7,
    lessonNo: 3,
    title: 'Sở thích & Thể thao',
    jpTitle: 'しゅみと スポーツ',
    objective: 'Hỏi và trả lời về sở thích cá nhân và các môn thể thao yêu thích.',
    vocab: [
      { jp: '趣味', reading: 'しゅみ', romaji: 'shumi', vi: 'Sở thích' },
      { jp: 'サッカー', reading: 'サッカー', romaji: 'sakkaa', vi: 'Bóng đá' },
      { jp: '音楽', reading: 'おんがく', romaji: 'ongaku', vi: 'Âm nhạc' },
      { jp: '聞きます', reading: 'ききます', romaji: 'kikimasu', vi: 'Nghe' },
      { jp: '読みます', reading: 'よみます', romaji: 'yomimasu', vi: 'Đọc' },
      { jp: '泳ぎます', reading: 'およぎます', romaji: 'oyogimasu', vi: 'Bơi lội' },
    ],
    grammar: [
      {
        pattern: '趣味は N です。/ Vることです。',
        meaning: 'Sở thích của tôi là N / là làm việc V.',
        explanation: 'Thêm こと sau động từ thể từ điển để biến hành động thành danh từ.',
        exampleJp: '私の 趣味は 音楽を 聞くことです。',
        exampleVi: 'Sở thích của em là nghe nhạc.',
      },
    ],
    dialogue: [
      { speaker: 'Huy', jp: 'しゅみは なんですか。', reading: 'しゅみは なんですか。', vi: 'Sở thích của bạn là gì?' },
      { speaker: 'Hana', jp: 'ほんを よむことです。', reading: 'ほんを よむことです。', vi: 'Là đọc sách.' },
    ],
    quiz: [
      {
        question: 'Cụm từ nào nghĩa là "nghe nhạc"?',
        options: ['おんがくを ききます', 'ほんを よみます', 'サッカーを します', 'みずを のみます'],
        correctIndex: 0,
        explanation: 'おんがく (âm nhạc) + を + ききます (nghe).',
      },
    ],
  },
  {
    id: 'thcs_7_b4',
    grade: 7,
    lessonNo: 4,
    title: 'Thời tiết & Bốn mùa',
    jpTitle: 'てんきと きせつ',
    objective: 'Miêu tả thời tiết bốn mùa xuân, hạ, thu, đông bằng tính từ đuôi い.',
    vocab: [
      { jp: '春', reading: 'はる', romaji: 'haru', vi: 'Mùa xuân' },
      { jp: '夏', reading: 'なつ', romaji: 'natsu', vi: 'Mùa hạ' },
      { jp: '秋', reading: 'あき', romaji: 'aki', vi: 'Mùa thu' },
      { jp: '冬', reading: 'ふゆ', romaji: 'fuyu', vi: 'Mùa đông' },
      { jp: '暑い', reading: 'あつい', romaji: 'atsui', vi: 'Nóng' },
      { jp: '寒い', reading: 'さむい', romaji: 'samui', vi: 'Lạnh' },
    ],
    grammar: [
      {
        pattern: 'Tính từ い + です / くないです。',
        meaning: 'Khẳng định / phủ định của tính từ đuôi い.',
        explanation: 'Bỏ い thêm くない để chuyển sang phủ định (暑い → 暑くない).',
        exampleJp: '今日は あまり 寒くないです。',
        exampleVi: 'Hôm nay trời không lạnh lắm.',
      },
    ],
    dialogue: [
      { speaker: 'An', jp: 'きょうの てんきは どうですか。', reading: 'きょうの てんきは どうですか。', vi: 'Thời tiết hôm nay thế nào?' },
      { speaker: 'Mai', jp: 'あついですが、いい てんきです。', reading: 'あついですが、いい てんきです。', vi: 'Hơi nóng nhưng thời tiết đẹp.' },
    ],
    quiz: [
      {
        question: 'Thể phủ định của さむい (lạnh) là gì?',
        options: ['さむいじゃない', 'さむくない', 'さむでした', 'さむかった'],
        correctIndex: 1,
        explanation: 'Tính từ đuôi い chuyển phủ định bằng cách đổi い → くない.',
      },
    ],
  },

  // ===================== LỚP 8 =====================
  {
    id: 'thcs_8_b1',
    grade: 8,
    lessonNo: 1,
    title: 'Địa điểm & Chỉ đường',
    jpTitle: 'ばしょと みちあんない',
    objective: 'Hỏi vị trí địa điểm bằng どこ / あります / います và từ chỉ phương hướng.',
    vocab: [
      { jp: '駅', reading: 'えき', romaji: 'eki', vi: 'Nhà ga' },
      { jp: '図書館', reading: 'としょかん', romaji: 'toshokan', vi: 'Thư viện' },
      { jp: '右', reading: 'みぎ', romaji: 'migi', vi: 'Bên phải' },
      { jp: '左', reading: 'ひだり', romaji: 'hidari', vi: 'Bên trái' },
      { jp: '前', reading: 'まえ', romaji: 'mae', vi: 'Phía trước' },
      { jp: '近く', reading: 'ちかく', romaji: 'chikaku', vi: 'Gần' },
    ],
    grammar: [
      {
        pattern: 'N1 は N2 の [vị trí] に あります。',
        meaning: 'Vật/địa điểm N1 ở [vị trí] của N2.',
        explanation: 'Dùng あります cho đồ vật/địa điểm, dùng います cho người và động vật.',
        exampleJp: '図書館は 駅の 近くに あります。',
        exampleVi: 'Thư viện ở gần nhà ga.',
      },
    ],
    dialogue: [
      { speaker: 'Khách', jp: 'すみません、としょかんは どこですか。', reading: 'すみません、としょかんは どこですか。', vi: 'Xin lỗi, thư viện ở đâu vậy ạ?' },
      { speaker: 'Tùng', jp: 'えきの ひだりに あります。', reading: 'えきの ひだりに あります。', vi: 'Ở bên trái nhà ga ạ.' },
    ],
    quiz: [
      {
        question: 'Khi nói "thư viện ở phía trước trường", dùng động từ nào?',
        options: ['います', 'あります', 'いきます', 'します'],
        correctIndex: 1,
        explanation: 'Địa điểm, tòa nhà, đồ vật dùng あります.',
      },
    ],
  },
  {
    id: 'thcs_8_b2',
    grade: 8,
    lessonNo: 2,
    title: 'Mua sắm & Giá tiền',
    jpTitle: 'かいものと ねだん',
    objective: 'Hỏi giá tiền bằng いくらですか và gọi mua đồ lịch sự trong cửa hàng.',
    vocab: [
      { jp: 'いくら', reading: 'いくら', romaji: 'ikura', vi: 'Bao nhiêu tiền' },
      { jp: '円', reading: 'えん', romaji: 'en', vi: 'Yên Nhật' },
      { jp: '高い', reading: 'たかい', romaji: 'takai', vi: 'Đắt / Cao' },
      { jp: '安い', reading: 'やすい', romaji: 'yasui', vi: 'Rẻ' },
      { jp: 'ください', reading: 'ください', romaji: 'kudasai', vi: 'Cho tôi / Vui lòng cho' },
      { jp: 'かばん', reading: 'かばん', romaji: 'kaban', vi: 'Cặp sách / Túi xách' },
    ],
    grammar: [
      {
        pattern: 'N を ください。',
        meaning: 'Làm ơn cho tôi món N.',
        explanation: 'Mẫu câu cực kỳ thông dụng khi mua hàng hoặc gọi món ăn.',
        exampleJp: 'この かばんを ください。',
        exampleVi: 'Cho em lấy chiếc cặp này ạ.',
      },
    ],
    dialogue: [
      { speaker: 'Lan', jp: 'この ノートは いくらですか。', reading: 'この ノートは いくらですか。', vi: 'Quyển vở này bao nhiêu tiền ạ?' },
      { speaker: 'Nhân viên', jp: 'ひゃくえんです。', reading: 'ひゃくえんです。', vi: '100 yên ạ.' },
      { speaker: 'Lan', jp: 'じゃあ、これを ください。', reading: 'じゃあ、これを ください。', vi: 'Vậy cho em lấy quyển này ạ.' },
    ],
    quiz: [
      {
        question: 'Muốn hỏi giá tiền, em dùng từ để hỏi nào?',
        options: ['いくつ', 'いくら', 'どこ', 'だれ'],
        correctIndex: 1,
        explanation: 'いくら dùng để hỏi giá tiền.',
      },
    ],
  },
  {
    id: 'thcs_8_b3',
    grade: 8,
    lessonNo: 3,
    title: 'Ẩm thực & Rủ bạn đi ăn',
    jpTitle: 'たべものと さそい',
    objective: 'Dùng thể Vましょう / Vませんか để mời rủ bạn bè cùng ăn uống, vui chơi.',
    vocab: [
      { jp: 'おいしい', reading: 'おいしい', romaji: 'oishii', vi: 'Ngon' },
      { jp: 'ラーメン', reading: 'ラーメン', romaji: 'raamen', vi: 'Mì Ramen' },
      { jp: 'すし', reading: 'すし', romaji: 'sushi', vi: 'Sushi' },
      { jp: '一緒に', reading: 'いっしょに', romaji: 'issho ni', vi: 'Cùng nhau' },
      { jp: 'レストラン', reading: 'レストラン', romaji: 'resutoran', vi: 'Nhà hàng' },
    ],
    grammar: [
      {
        pattern: '一緒に Vませんか。→ ええ、Vましょう。',
        meaning: 'Cùng làm V nhé? → Ừ, cùng làm đi!',
        explanation: 'Vませんか mang sắc thái mời rủ lịch sự; Vましょう dùng để đồng ý hoặc đề nghị.',
        exampleJp: '一緒に ラーメンを 食べませんか。',
        exampleVi: 'Mình cùng đi ăn ramen nhé?',
      },
    ],
    dialogue: [
      { speaker: 'Đức', jp: 'いっしょに 昼ごはんを 食べませんか。', reading: 'いっしょに ひるごはんを たべませんか。', vi: 'Đi ăn trưa cùng mình không?' },
      { speaker: 'Trang', jp: 'ええ、食べましょう！', reading: 'ええ、たべましょう！', vi: 'Ừ, đi ăn thôi!' },
    ],
    quiz: [
      {
        question: 'Cách đồng ý tích cực khi bạn rủ いっしょに行きませんか là:',
        options: ['いいえ、いきません', 'ええ、いきましょう', 'わかりません', 'たかいです'],
        correctIndex: 1,
        explanation: 'ええ、いきましょう nghĩa là "Ừ, cùng đi thôi!".',
      },
    ],
  },
  {
    id: 'thcs_8_b4',
    grade: 8,
    lessonNo: 4,
    title: 'Sức khỏe & Sinh hoạt lành mạnh',
    jpTitle: 'けんこうと からだ',
    objective: 'Biết nói về các bộ phận cơ thể và đưa ra lời khuyên giữ gìn sức khỏe cơ bản.',
    vocab: [
      { jp: '元気', reading: 'げんき', romaji: 'genki', vi: 'Khỏe mạnh' },
      { jp: '頭', reading: 'あたま', romaji: 'atama', vi: 'Đầu' },
      { jp: '痛い', reading: 'いたい', romaji: 'itai', vi: 'Đau' },
      { jp: '病院', reading: 'びょういん', romaji: 'byouin', vi: 'Bệnh viện' },
      { jp: '休みます', reading: 'やすみます', romaji: 'yasumimasu', vi: 'Nghỉ ngơi' },
    ],
    grammar: [
      {
        pattern: 'N が 痛いです。/ Vてください。',
        meaning: 'Bị đau N. / Hãy làm V đi.',
        explanation: 'Dùng thể て + ください để nhờ vả hoặc khuyên nhẹ nhàng.',
        exampleJp: '頭が 痛いですから、ゆっくり 休んでください。',
        exampleVi: 'Vì đau đầu nên bạn hãy nghỉ ngơi đi nhé.',
      },
    ],
    dialogue: [
      { speaker: 'Thầy', jp: 'だいじょうぶですか。', reading: 'だいじょうぶですか。', vi: 'Em có ổn không?' },
      { speaker: 'Khoa', jp: 'すみません、あたまが いたいです。', reading: 'すみません、あたまが いたいです。', vi: 'Thưa thầy, em bị đau đầu ạ.' },
    ],
    quiz: [
      {
        question: 'Từ nào nghĩa là "bệnh viện"?',
        options: ['びょういん', 'がっこう', 'としょかん', 'えき'],
        correctIndex: 0,
        explanation: 'びょういん (byouin) nghĩa là bệnh viện.',
      },
    ],
  },

  // ===================== LỚP 9 =====================
  {
    id: 'thcs_9_b1',
    grade: 9,
    lessonNo: 1,
    title: 'Ước mơ & Nghề nghiệp tương lai',
    jpTitle: 'しょうらいの ゆめ',
    objective: 'Diễn đạt mong muốn bản thân bằng Vたい và mục tiêu tương lai bằng N に なりたい.',
    vocab: [
      { jp: '夢', reading: 'ゆめ', romaji: 'yume', vi: 'Ước mơ' },
      { jp: '将来', reading: 'しょうらい', romaji: 'shourai', vi: 'Tương lai' },
      { jp: '医者', reading: 'いしゃ', romaji: 'isha', vi: 'Bác sĩ' },
      { jp: 'エンジニア', reading: 'エンジニア', romaji: 'enjinia', vi: 'Kỹ sư' },
      { jp: '日本へ 行きたい', reading: 'にほんへ いきたい', romaji: 'Nihon e ikitai', vi: 'Muốn đi Nhật Bản' },
    ],
    grammar: [
      {
        pattern: 'N に なりたいです。',
        meaning: 'Tôi muốn trở thành N.',
        explanation: 'Dùng trợ từ に trước なりたい (muốn trở thành) để nêu nghề nghiệp mơ ước.',
        exampleJp: '将来、私は 先生に なりたいです。',
        exampleVi: 'Trong tương lai em muốn trở thành giáo viên.',
      },
      {
        pattern: 'V(bỏ ます) + たいです。',
        meaning: 'Tôi muốn làm hành động V.',
        explanation: 'Biểu thị mong muốn của bản thân (chia như tính từ đuôi い).',
        exampleJp: '高校で 日本語を もっと 勉強したいです。',
        exampleVi: 'Lên cấp 3 em muốn học tiếng Nhật nhiều hơn nữa.',
      },
    ],
    dialogue: [
      { speaker: 'Phúc', jp: 'しょうらいの ゆめは なんですか。', reading: 'しょうらいの ゆめは なんですか。', vi: 'Ước mơ tương lai của bạn là gì?' },
      { speaker: 'Thảo', jp: 'エンジニアに なりたいです。', reading: 'エンジニアに なりたいです。', vi: 'Mình muốn trở thành kỹ sư.' },
    ],
    quiz: [
      {
        question: 'Chọn câu đúng nghĩa "Em muốn trở thành bác sĩ":',
        options: ['いしゃを なりたいです', 'いしゃに なりたいです', 'いしゃが なりたいです', 'いしゃで なりたいです'],
        correctIndex: 1,
        explanation: 'Mẫu câu chuẩn là N に なりたいです.',
      },
    ],
  },
  {
    id: 'thcs_9_b2',
    grade: 9,
    lessonNo: 2,
    title: 'Kỷ niệm & Trải nghiệm (Thể た)',
    jpTitle: 'おもいでと けいけん',
    objective: 'Kể về trải nghiệm đã từng làm bằng mẫu Vた ことが あります.',
    vocab: [
      { jp: '思い出', reading: 'おもいで', romaji: 'omoide', vi: 'Kỷ niệm' },
      { jp: '旅行', reading: 'りょこう', romaji: 'ryokou', vi: 'Du lịch' },
      { jp: '写真', reading: 'しゃしん', romaji: 'shashin', vi: 'Ảnh chụp' },
      { jp: '富士山', reading: 'ふじさん', romaji: 'Fujisan', vi: 'Núi Phú Sĩ' },
      { jp: '見た', reading: 'みた', romaji: 'mita', vi: 'Đã xem / Đã nhìn thấy' },
    ],
    grammar: [
      {
        pattern: 'V-た ことが あります。',
        meaning: 'Tôi đã từng làm V.',
        explanation: 'Dùng động từ thể quá khứ ngắn (thể た) + ことが あります để kể trải nghiệm.',
        exampleJp: 'すしを 食べた ことが あります。',
        exampleVi: 'Em đã từng ăn sushi rồi.',
      },
    ],
    dialogue: [
      { speaker: 'Nhi', jp: 'ふじさんを みた ことが ありますか。', reading: 'ふじさんを みた ことが ありますか。', vi: 'Bạn đã từng nhìn thấy núi Phú Sĩ chưa?' },
      { speaker: 'Bảo', jp: 'いいえ、ありません。でも、いきたいです！', reading: 'いいえ、ありません。でも、いきたいです！', vi: 'Chưa từng, nhưng mình rất muốn đi!' },
    ],
    quiz: [
      {
        question: 'Trước ことがあります ta dùng thể nào của động từ?',
        options: ['Thể ます', 'Thể た', 'Thể ない', 'Thể て'],
        correctIndex: 1,
        explanation: 'Mẫu trải nghiệm là V-た ことがあります.',
      },
    ],
  },
  {
    id: 'thcs_9_b3',
    grade: 9,
    lessonNo: 3,
    title: 'So sánh & Ý kiến cá nhân',
    jpTitle: 'ひかくと いけん',
    objective: 'So sánh hai đối tượng và bày tỏ suy nghĩ bằng 〜と 思います.',
    vocab: [
      { jp: '一番', reading: 'いちばん', romaji: 'ichiban', vi: 'Nhất' },
      { jp: 'より', reading: 'より', romaji: 'yori', vi: 'Hơn' },
      { jp: '思います', reading: 'おもいます', romaji: 'omoimasu', vi: 'Nghĩ rằng' },
      { jp: '難しい', reading: 'むずかしい', romaji: 'muzukashii', vi: 'Khó' },
      { jp: '面白い', reading: 'おもしろい', romaji: 'omoshiroi', vi: 'Thú vị' },
    ],
    grammar: [
      {
        pattern: 'A は B より [tính từ] です。',
        meaning: 'A [tính từ] hơn B.',
        explanation: 'Đặt đối tượng được đem ra làm mốc so sánh trước より.',
        exampleJp: '夏は 春より 暑いです。',
        exampleVi: 'Mùa hè nóng hơn mùa xuân.',
      },
      {
        pattern: '〜と 思います。',
        meaning: 'Tôi nghĩ rằng ...',
        explanation: 'Dùng thể thường (普通形) trước と 思います.',
        exampleJp: '日本語は 面白いと 思います。',
        exampleVi: 'Em nghĩ tiếng Nhật rất thú vị.',
      },
    ],
    dialogue: [
      { speaker: 'Minh', jp: 'かんじは どう おもいますか。', reading: 'かんじは どう おもいますか。', vi: 'Bạn thấy Kanji thế nào?' },
      { speaker: 'Linh', jp: 'むずかしいですが、おもしろいと おもいます。', reading: 'むずかしいですが、おもしろいと おもいます。', vi: 'Khó nhưng mình nghĩ rất thú vị.' },
    ],
    quiz: [
      {
        question: 'Câu nào mang nghĩa "Mình nghĩ hôm nay rất vui"?',
        options: ['きょうは たのしいですと おもいます', 'きょうは たのしいと おもいます', 'きょうは たのしいを おもいます', 'きょうは たのしいが おもいます'],
        correctIndex: 1,
        explanation: 'Trước と おもいます dùng thể thường (không giữ です với tính từ い).',
      },
    ],
  },
  {
    id: 'thcs_9_b4',
    grade: 9,
    lessonNo: 4,
    title: 'Ôn tập tổng hợp cuối cấp 2',
    jpTitle: 'ちゅうがっこう そうふくしゅう',
    objective: 'Kết nối lý do (〜から), hành động liên tiếp (〜て) và bày tỏ cảm ơn trước kỳ thi chuyển cấp.',
    vocab: [
      { jp: '卒業', reading: 'そつぎょう', romaji: 'sotsugyou', vi: 'Tốt nghiệp' },
      { jp: '高校', reading: 'こうこう', romaji: 'koukou', vi: 'Trường cấp 3 (THPT)' },
      { jp: '頑張ります', reading: 'がんばります', romaji: 'ganbarimasu', vi: 'Cố gắng hết sức' },
      { jp: '友達', reading: 'ともだち', romaji: 'tomodachi', vi: 'Bạn bè' },
      { jp: '応援します', reading: 'おうえんします', romaji: 'ouen shimasu', vi: 'Cổ vũ / Ủng hộ' },
    ],
    grammar: [
      {
        pattern: 'Lý do + から、Kết quả。',
        meaning: 'Vì ... nên ...',
        explanation: 'Dùng から nối hai mệnh đề để giải thích nguyên nhân tự nhiên.',
        exampleJp: '試験が ありますから、毎日 頑張ります。',
        exampleVi: 'Vì có kỳ thi nên mỗi ngày em đều cố gắng.',
      },
    ],
    dialogue: [
      { speaker: 'Sơn', jp: 'もうすぐ そつぎょうですね。', reading: 'もうすぐ そつぎょうですね。', vi: 'Sắp tốt nghiệp rồi nhỉ.' },
      { speaker: 'Vy', jp: 'はい、こうこうでも がんばりましょう！', reading: 'はい、こうこうでも がんばりましょう！', vi: 'Ừ, lên cấp 3 cũng cùng cố gắng nhé!' },
    ],
    quiz: [
      {
        question: 'Từ nào nghĩa là "cố gắng hết sức"?',
        options: ['そつぎょう', 'がんばります', 'おうえんします', 'やすみます'],
        correctIndex: 1,
        explanation: 'がんばります (ganbarimasu) nghĩa là cố gắng hết sức.',
      },
      {
        question: 'Trợ từ liên kết nào dùng để nêu lý do "vì ... nên ..."?',
        options: ['より', 'から', 'まで', 'しか'],
        correctIndex: 1,
        explanation: 'から diễn tả nguyên nhân / lý do trong câu.',
      },
    ],
  },
];
