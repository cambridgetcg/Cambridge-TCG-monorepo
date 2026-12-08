/** A bounded editorial selection, independent of database image records. */
export interface OnePieceEditorialCard {
  cardNumber: string;
  name: string;
  setLabel: string;
  language: "en";
  src: string;
  width: number;
  height: number;
  alt: string;
  sourceUrl: string;
  sourceImageUrl: string;
  retrievedAt: string;
  sha256: string;
  attribution: string;
  /** Hide a selection manually; removing public files and caches is separate. */
  visible: boolean;
}

export const ONE_PIECE_EDITORIAL_REVIEW = {
  reviewedOn: "2026-10-09",
  publication: "manually-reviewed-editorial-selection",
  removal: "manual",
  scope: "Three official English sample images selected for Cambridge's local website design at the project owner's request. This is not a publisher licence or a database takedown check.",
  method: "Official card records and complete sample images checked. Original PNG bytes, SAMPLE labels and embedded copyright retained; individual illustrators are not established by these records.",
  credit: "Official card samples from BANDAI. © Eiichiro Oda/Shueisha · © Eiichiro Oda/Shueisha, Toei Animation.",
} as const;

export const ONE_PIECE_CARDS: readonly OnePieceEditorialCard[] = [
  {
    cardNumber: "ST01-001",
    name: "Monkey.D.Luffy",
    setLabel: "Straw Hat Crew · ST-01",
    language: "en",
    src: "/images/one-piece/cards/ST01-001.png",
    width: 600,
    height: 838,
    alt: "Luffy reaches forward in a red coat, with his straw hat on his back; the complete leader card retains its SAMPLE mark.",
    sourceUrl: "https://en.onepiece-cardgame.com/cardlist/?search=true&freewords=ST01-001",
    sourceImageUrl: "https://en.onepiece-cardgame.com/images/cardlist/card/ST01-001.png?260929",
    retrievedAt: "2026-10-09T15:01:07.983074Z",
    sha256: "e9587b994cf7216bfd20513cc55f602421097ea30781aeb6bad9c8f948a664e7",
    attribution: ONE_PIECE_EDITORIAL_REVIEW.credit,
    visible: true,
  },
  {
    cardNumber: "OP01-025",
    name: "Roronoa Zoro",
    setLabel: "Romance Dawn · OP01",
    language: "en",
    src: "/images/one-piece/cards/OP01-025.png",
    width: 600,
    height: 838,
    alt: "Zoro stands with his swords and green robe against a violet sky; the complete character card retains its SAMPLE mark.",
    sourceUrl: "https://en.onepiece-cardgame.com/cardlist/?search=true&freewords=OP01-025",
    sourceImageUrl: "https://en.onepiece-cardgame.com/images/cardlist/card/OP01-025.png?260929",
    retrievedAt: "2026-10-09T15:01:08.102512Z",
    sha256: "e08d9914fdf5e51b6c7dee76c3bbc793c695f1c572fabeded2479e1c78936c98",
    attribution: ONE_PIECE_EDITORIAL_REVIEW.credit,
    visible: true,
  },
  {
    cardNumber: "OP01-016",
    name: "Nami",
    setLabel: "Romance Dawn · OP01",
    language: "en",
    src: "/images/one-piece/cards/OP01-016.png",
    width: 600,
    height: 838,
    alt: "Nami smiles while holding her blue staff against a pale sky; the complete character card retains its SAMPLE mark.",
    sourceUrl: "https://en.onepiece-cardgame.com/cardlist/?search=true&freewords=OP01-016",
    sourceImageUrl: "https://en.onepiece-cardgame.com/images/cardlist/card/OP01-016.png?260929",
    retrievedAt: "2026-10-09T15:01:08.431752Z",
    sha256: "7f7e4c957ae2e227a76d8b3fe1ca14ab63625a8312bdb8de34a0049a7d44d687",
    attribution: ONE_PIECE_EDITORIAL_REVIEW.credit,
    visible: true,
  },
];
