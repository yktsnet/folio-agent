// Answers Gemini actually returned in production (before normalize_answer). Add new format-breaking cases here.
// No expected values; only check with findAnswerFormatViolations that no violations remain after fixing.

export const REAL_ANSWER_LINKS = [
  { url: "https://zenn.dev/yktsnet/articles/202604-nfc-attendance-raspberry-pi-2", title: "NFC勤怠キットの記事" },
  { url: "https://ykts.net/contact/", title: "Contactページ" },
];

export const REAL_ANSWERS: { found: string; answer: string }[] = [
  {
    found: "0.6.2 production: a relative-path link to an in-site page, [Works](/), was left as is",
    answer: `私の制作実績は、個人開発の道具から業務システムの近代化まで多岐にわたります。一部を抜粋してご紹介します。

01 NFC Attendance Kit
マンション管理現場向けに、NFCカードをかざすだけで打刻できる勤怠管理システムです。既存のExcel運用を一切変えずに記録を自動化し、管理工数を月5時間削減しました。

02 Excel Kanri
既存のExcel帳票と共有フォルダ運用を維持したまま、Webフォーム生成や全文検索を後付けするモジュール群です。現場の覚え直しを強いない設計を重視しています。

03 Cat Feed Tracker
猫の給餌棚の開閉を検知し、LINEで状況を共有する家庭向けIoTです。必要に応じて機能を足していくリーンな開発手法をとっています。

このほか、開発チームの生産性を高める「sdlc-kit」や、バックテスト探索パイプラインなど、技術記事で制作経緯を公開しているものも多数あります。

詳細は [Works](/) に一覧があります。制作の背景や技術的な工夫については、各プロジェクトの対応するZenn記事もあわせてご覧ください。

個別のプロジェクトや具体的な導入について詳しくお聞きになりたい場合は、Contactページからお問い合わせください。`,
  },
  {
    found: "0.6.2 production: listed in-site pages as relative-path links labeled 'title • site name'",
    answer: `事業の数字から直すべきものを決め、現場のやり方を変えずに作り、人が回せる形にして残すという順番を大切にしています。まず会計などの数字を見て原価構造から課題を特定し、現場が今使っているツールや手順をそのまま活かした形で自動化を後付けします。

システムは納めて終わりではなく、現場で運用が定着するまで見守り、使いづらい部分を直しながらチームが自走できる形にして引き渡します。個人の受託から組織の制度づくりまで、この三つのプロセスを一人で一貫して通すのが私のやり方です。

より具体的な仕事の実例や原則については、以下のページでも詳しく説明しています。

Works: [Works • ykts.net](/)
考え方: [Principles • ykts.net](/principles)
導入の経緯: [Impact • ykts.net](/impact)`,
  },
];
