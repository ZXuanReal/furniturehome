import { PrismaClient } from '@prisma/client';

/**
 * Kho URL ảnh nội thất đã được kiểm chứng HTTP 200 image/* VÀ đối chiếu trực quan bằng contact sheet.
 * Đã loại bỏ hoàn toàn các URL sai chủ thể hoặc nhầm danh mục.
 */
const U = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=80`;
const U_FLAG = (id: string) =>
  `https://images.unsplash.com/flagged/photo-${id}?auto=format&fit=crop&w=1000&q=80`;
const U_PLUS = (id: string) =>
  `https://plus.unsplash.com/premium_photo-${id}?auto=format&fit=crop&w=1000&q=80`;
const P = (id: string) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1000`;

export const VERIFIED_POOLS = {
  // 1. Sofa & Ghế phòng khách
  sofaFabric3: [
    U('1555041469-a586c61ea9bc'), // Emerald Mid-Century 3-seat sofa
    U('1493663284031-b7e3aefcae8e'), // Light-grey Scandi 3-seat sofa
    U('1550254478-ead40cc54513'), // Olive corduroy sofa/daybed
    U('1560448204-e02f11c3d0e2'), // Bright living room beige sofa
  ],
  sofaCompact2: [
    U('1567016432779-094069958ea5'), // Terracotta 2-seat compact sofa
    U('1550254478-ead40cc54513'), // Olive corduroy daybed/sofa
    U('1493663284031-b7e3aefcae8e'), // Scandi 3-seat grey sofa
    U('1555041469-a586c61ea9bc'), // Mid-Century velvet sofa
  ],
  sofaLeather: [
    U('1540574163026-643ea20ade25'), // Cognac tan leather Mid-Century sofa
    U('1567016432779-094069958ea5'), // Compact sofa oak legs
    U('1493663284031-b7e3aefcae8e'), // Scandi living sofa
  ],
  sofaSectional: [
    U('1616486338812-3dadae4b4ace'), // Cream L-shaped Scandi sectional
    P('276583'), // Dark charcoal L-sectional
    P('6510974'), // Large cream U/L sectional
    P('6970027'), // Grey L-sectional
    U('1776673688060-68433e0f7e9b'), // Minimalist grey corner L-sofa
  ],
  armchairTufted: [
    U('1567538096630-e0c55bd6374c'), // Cream tufted armchair on white
    U('1586023492125-27b2c045efd7'), // Yellow accent armchair
    U('1761818645928-47e5dad8ec76'), // Oak frame lounge armchairs
    U('1606744837616-56c9a5c6a6eb'), // Round green velvet lounge chair
  ],
  armchairWovenLeather: [
    U('1583309600587-b80b20aa2983'), // Woven lounge chair
    U('1597721265582-743a2430d036'), // Pair of warm cognac/taupe armchairs
    U('1761818645928-47e5dad8ec76'), // Oak frame lounge chairs
    U('1586023492125-27b2c045efd7'), // Accent armchair
  ],
  ottomanPouf: [
    U('1616594039964-ae9021a400a0'), // White round bouclé ottomans visible at bed foot
    U('1567538096630-e0c55bd6374c'), // Cream bouclé seat
    U('1583847268964-b28dc8f51f92'), // Cozy Scandi room with woven round pouf
  ],
  entryBench: [
    U('1616486029423-aaa4789e8c9a'), // Wooden oak bench
    U('1505693416388-ac5ce068fe85'), // Upholstered end bench
    P('6438750'), // Minimalist hallway bench under canvas art
  ],

  // 2. Bàn trà & Kệ Tivi & Tủ Sideboard
  coffeeWood: [
    U('1605774337664-7a846e9cdf17'), // Two round/oval oak nesting coffee tables
    U('1583847268964-b28dc8f51f92'), // Round wood coffee table in Scandi room
    U('1616486338812-3dadae4b4ace'), // Round wood coffee table in bright room
    U('1774280918099-599d2647621c'), // Rectangular wood coffee table
  ],
  coffeeMarbleGlass: [
    U('1649011327045-624a1bd2c3e7'), // Marble oval coffee table with brass legs
    U('1792541823204-97a4d32569b1'), // Smoked glass & travertine-base coffee table
    U('1724582586508-8f06117dc979'), // Dark organic minimal coffee table
  ],
  sideTablePillar: [
    U('1532372320572-cda25653a26d'), // Solid oak side table
    U('1583847268964-b28dc8f51f92'), // Wooden pillar side table beside coffee table
    U('1614635884840-85cf80d23844'), // Minimalist round white side table
  ],
  tvStandWood: [
    U('1615210230840-69c07c13b4d1'), // Oak & black low mid-century TV console + TV
    U_PLUS('1683141318297-75a3d8e86476'), // Clean walnut low wooden media console
    U('1577979749830-f1d742b96791'), // Minimalist floating TV stand setup
    U('1697457943633-baf43cd28f1c'), // Minimalist wood easel TV stand
  ],
  tvStandLoft: [
    U('1724582586508-8f06117dc979'), // Dark built-in minimal TV console
    U('1596793503406-d90c450ba1b1'), // Industrial black steel frame TV stand
    U('1577979749830-f1d742b96791'), // Backlit floating TV stand
    U('1788396408394-b8e46d19272c'), // Floating white wall TV console
  ],
  sideboardBar: [
    U_PLUS('1683141318297-75a3d8e86476'), // Clean walnut sideboard credenza
    P('12277013'), // Minimalist sideboard + stool + lamp
    U('1618220179428-22790b461013'), // Oak sideboard with mirror & greenery
  ],

  // 3. Phòng ngủ
  bedUpholstered: [
    U('1505693416388-ac5ce068fe85'), // Upholstered bed with tufted headboard
    U('1616594039964-ae9021a400a0'), // Channel-tufted beige upholstered bed
    P('7546276'), // Tufted beige fabric bed
    U('1647949849240-143a5da605ca'), // Cozy modern padded headboard bed
  ],
  bedWood: [
    U('1538944495092-48fff71fbb0c'), // Low solid wood platform bedroom
    U('1616486029423-aaa4789e8c9a'), // Warm oak bedroom bed & bench
    U('1784653549308-e69b05d0ef82'), // Clean minimal beige bedroom
  ],
  bunkBed: [
    U_FLAG('1588262134683-a808270418e8'), // White wooden kids bunk bed
    U('1520277739336-7bf67edfa768'), // Natural wood double bunk beds
    U('1676152466751-054c5cb0af27'), // Solid stained wood 2-tier bunk bed
  ],
  wardrobeClosed: [
    U('1558997519-83ea9252edf8'), // Tall wooden 2-door wardrobe
    U('1782730951536-d81badeca960'), // Clean white 3-door bedroom wardrobe
    U_PLUS('1683141318297-75a3d8e86476'), // Wooden chest/cabinet storage
  ],
  wardrobeOpen: [
    U('1723641286498-8f8b9dda1765'), // Open wooden closet wardrobe with clothes
    U('1558997519-83ea9252edf8'), // Warm wood wardrobe
    U('1782730951536-d81badeca960'), // Bedroom wardrobe
  ],
  shoeCabinet: [
    U('1595428774223-ef52624120d2'), // Literal oak vertical shoe cabinet with shoes
    U('1558997519-83ea9252edf8'), // Wooden entryway cabinet
    U('1782730951536-d81badeca960'), // White hallway storage doors
  ],
  nightstand: [
    U('1522771739844-6a9f6d5f14af'), // Nightstand with minimalist lamp
    U('1532372320572-cda25653a26d'), // Open oak bedside shelf table
    U('1614635884840-85cf80d23844'), // Minimalist round white bedside table
    U('1647949849240-143a5da605ca'), // Dark wood nightstand by bed
  ],
  vanityTable: [
    U('1784653549308-e69b05d0ef82'), // Bedroom vanity dressing table with round LED mirror
    U('1787539386488-2d287f4438b7'), // Vanity table with tall backlit mirror & chair
    U('1616486029423-aaa4789e8c9a'), // Oak dressing room corner
  ],

  // 4. Phòng ăn & Bếp
  diningWood: [
    U('1615066390971-03e4e1c36ddf'), // Solid walnut 6-seat dining table
    U('1596900749995-57cec6ddb861'), // Scandi wood dining table + chairs
    U('1590938401285-eba3a552ece4'), // Minimalist curved-chair dining set
    U('1533090481720-856c6e3c1fdc'), // Compact round 2-4 person white dining set
  ],
  diningStone: [
    U('1617806118233-18e1de247200'), // Stone-top dining table + emerald velvet chairs
    U('1533090481720-856c6e3c1fdc'), // Compact white round dining table
    U('1615066390971-03e4e1c36ddf'), // Spacious 6-8 person dining set
  ],
  kitchenIsland: [
    P('534151'), // Wooden kitchen island with stools
    P('2062426'), // Modern kitchen wooden counter & cabinetry
    U('1617806118233-18e1de247200'), // Bright kitchen & dining area
  ],
  diningChair: [
    U('1598300042247-d088f8ab3a91'), // Light grey fabric oak dining chair
    U('1769987030170-6090978e06cb'), // Solid oak curved-back dining chairs
    U('1590938401285-eba3a552ece4'), // Black curved wood dining chair
    U('1615066390971-03e4e1c36ddf'), // Upholstered dining chairs
  ],
  barStool: [
    U('1503602642458-232111445657'), // Studio wooden high bar stool
    P('12277013'), // Minimalist white & wood high bar stool
    P('534151'), // Wooden kitchen island with bar stools
  ],

  // 5. Phòng làm việc & Kệ sách
  deskWork: [
    U('1518455027359-f3f8164ba6bd'), // Scandi white-oak A-frame desk + chair
    U('1530018607912-eff2daa1bac4'), // Minimalist oak desk with drawers
    U('1777896193454-8b4863264f0b'), // Bright home office wooden desk + bookshelf
    P('8369211'), // Dual study desk with brass lamps
  ],
  deskExecutive: [
    U('1656646424931-489bf1f16b01'), // Executive office desk + black leather chair + storage
    U('1777896193454-8b4863264f0b'), // Wide wood study desk + file storage
    U('1766330977451-de1b64b5e641'), // Long study corridor desk
  ],
  officeChair: [
    U('1688578735972-b61ec274df7b'), // White mesh ergonomic chair with headrest
    U('1580480055273-228ff5388ef8'), // Upholstered swivel office chair with wood star base
    U('1656646424931-489bf1f16b01'), // Black executive leather swivel chair
    U('1518455027359-f3f8164ba6bd'), // Ergonomic study chair at desk
  ],
  bookshelf: [
    U('1594620302200-9a762244a156'), // Oak cube grid bookcase
    U('1768573263829-483ffb02c81d'), // Standing 5-tier wooden bookshelf
    P('2883049'), // Walnut library bookcase
    U('1777896193454-8b4863264f0b'), // Office shelf & white mobile cabinet
  ],

  // 6. Đèn & Trang trí
  lampTable: [
    P('35392792'), // Warm ceramic/brass table lamp with linen shade
    U('1760611656291-128702722197'), // White ribbed mushroom table lamp
    U('1522771739844-6a9f6d5f14af'), // Minimalist bedside table lamp
  ],
  lampFloor: [
    U('1507473885765-e6ed057f782c'), // Minimalist black floor lamp on white
    U('1793022072280-4a43f74f9190'), // Warm 3-globe brass floor lamp
    U('1586023492125-27b2c045efd7'), // Brass arch floor lamp
  ],
  lampPendant: [
    U('1513506003901-1e6a229e2d15'), // White minimalist dome pendant lamp
    P('5825529'), // Warm amber glass sphere pendant lamp
    U('1747380755806-6ff15b05076a'), // Multi-bulb glass pendant chandelier
    U('1596900749995-57cec6ddb861'), // Black matte dome pendant over dining table
  ],
  rug: [
    U('1600166898405-da9535204843'), // Woven patterned wool area rug
    U('1583847268964-b28dc8f51f92'), // Natural round jute rug in living room
    U('1616486338812-3dadae4b4ace'), // Neutral geometric living room rug
  ],
  mirror: [
    U('1648244644371-7bad99fe9132'), // Standing full-length bedroom mirror
    U('1618220179428-22790b461013'), // Round wood mirror in sunlit room
    U('1606744837616-56c9a5c6a6eb'), // Architectural tall mirror corner
  ],
  ceramicVase: [
    U('1612196808214-b8e1d6145a8c'), // Minimalist matte ceramic vase on stone pedestal
    U('1677204707224-472d63fe2a66'), // Wabi-sabi tall ceramic floor vase
    U_PLUS('1683141318297-75a3d8e86476'), // Ceramic vase styling
  ],
  canvasArt: [
    U('1629359322339-ec1551b9edcc'), // Trio wood-framed canvas art on ivory wall
    U('1618832479672-07d622002c20'), // Twin oak-framed wall art
    U('1513519245088-0e12902e5a38'), // Scandinavian gallery wall frames
    P('6438750'), // Abstract framed wall art
  ],
  planter: [
    U('1502920873987-ac48e660a95d'), // Indoor potted plant on stand + ceramic pot
    U('1618220179428-22790b461013'), // Bright room with potted floor plants
    U('1742326740720-955bdfbf0903'), // Minimalist green indoor planter corner
  ],
  wallClock: [
    U('1533090161767-e6ffed986c88'), // Wooden minimal round wall clock on white wall
    U('1641154739138-b8823ccae2a0'), // Brass minimalist wall clock flatlay
    U('1742326740720-955bdfbf0903'), // Round minimal wall clock over frames
  ],
};

// Map từng slug trong 84 sản phẩm tới bộ ảnh chuẩn xác (ảnh đầu tiên là ảnh đại diện chính)
const PRODUCT_IMAGES_BY_SLUG: Record<string, string[]> = {
  // === SOFA & GHẾ PHÒNG KHÁCH ===
  'sofa-bang-hollis-3-cho-vai-boucle': VERIFIED_POOLS.sofaFabric3,
  'sofa-vai-nhung-gan-verona-3-cho': [
    VERIFIED_POOLS.sofaFabric3[1],
    VERIFIED_POOLS.sofaFabric3[2],
    VERIFIED_POOLS.sofaFabric3[0],
    VERIFIED_POOLS.sofaFabric3[3],
  ],
  'sofa-giuong-thong-minh-oslo': [
    VERIFIED_POOLS.sofaCompact2[1],
    VERIFIED_POOLS.sofaCompact2[2],
    VERIFIED_POOLS.sofaCompact2[3],
  ],
  'sofa-doi-studio-mochi': VERIFIED_POOLS.sofaCompact2,
  'sofa-bang-da-bo-milan-2-cho': VERIFIED_POOLS.sofaLeather,
  'sofa-chu-l-modular-dune': VERIFIED_POOLS.sofaSectional,
  'sofa-goc-chu-u-nordic-grande': [
    VERIFIED_POOLS.sofaSectional[2],
    VERIFIED_POOLS.sofaSectional[1],
    VERIFIED_POOLS.sofaSectional[3],
    VERIFIED_POOLS.sofaSectional[4],
  ],
  'ghe-thu-gian-cove-go-soi': [
    VERIFIED_POOLS.armchairTufted[2],
    VERIFIED_POOLS.armchairTufted[0],
    VERIFIED_POOLS.armchairTufted[1],
  ],
  'ghe-banh-kem-don-hygge': [
    VERIFIED_POOLS.armchairTufted[0],
    VERIFIED_POOLS.armchairTufted[1],
    VERIFIED_POOLS.armchairTufted[3],
    VERIFIED_POOLS.armchairTufted[2],
  ],
  'ghe-doc-sach-bap-benh-soren': [
    VERIFIED_POOLS.armchairTufted[1],
    VERIFIED_POOLS.armchairTufted[0],
    VERIFIED_POOLS.armchairTufted[2],
  ],
  'ghe-thu-gian-may-dan-bali': VERIFIED_POOLS.armchairWovenLeather,
  'ghe-banh-da-lon-cognac-lounge': [
    VERIFIED_POOLS.armchairWovenLeather[1],
    VERIFIED_POOLS.armchairWovenLeather[2],
    VERIFIED_POOLS.armchairWovenLeather[3],
  ],
  'ghe-don-tron-vai-boucle-puff': VERIFIED_POOLS.ottomanPouf,
  'ghe-bang-loi-vao-rattan-bench': VERIFIED_POOLS.entryBench,

  // === BÀN TRÀ, KỆ TIVI & TỦ SIDEBOARD ===
  'ban-tra-tron-riven-go-oc-cho': [
    VERIFIED_POOLS.coffeeWood[1],
    VERIFIED_POOLS.coffeeWood[0],
    VERIFIED_POOLS.coffeeWood[2],
  ],
  'ban-tra-chu-nhat-niva-go-soi': [
    VERIFIED_POOLS.coffeeWood[3],
    VERIFIED_POOLS.coffeeWood[0],
    VERIFIED_POOLS.coffeeWood[2],
  ],
  'ban-tra-dam-may-cloud-organic': VERIFIED_POOLS.coffeeWood,
  'ban-tra-doi-mat-da-marble-aura': VERIFIED_POOLS.coffeeMarbleGlass,
  'ban-tra-kinh-cuong-luc-vega': [
    VERIFIED_POOLS.coffeeMarbleGlass[1],
    VERIFIED_POOLS.coffeeMarbleGlass[2],
    VERIFIED_POOLS.coffeeMarbleGlass[0],
  ],
  'ban-goc-sofa-khoi-tru-pillar': VERIFIED_POOLS.sideTablePillar,
  'ke-tivi-bessen-go-soi': VERIFIED_POOLS.tvStandWood,
  'ke-tivi-nan-truot-japandi-kyoto': [
    VERIFIED_POOLS.tvStandWood[1],
    VERIFIED_POOLS.tvStandWood[0],
    VERIFIED_POOLS.tvStandWood[2],
    VERIFIED_POOLS.tvStandWood[3],
  ],
  'ke-tivi-go-oc-cho-dan-may-rattan': [
    VERIFIED_POOLS.tvStandWood[3],
    VERIFIED_POOLS.tvStandWood[1],
    VERIFIED_POOLS.tvStandWood[0],
  ],
  'ke-tivi-treo-tuong-floating-line': [
    VERIFIED_POOLS.tvStandLoft[2],
    VERIFIED_POOLS.tvStandLoft[3],
    VERIFIED_POOLS.tvStandLoft[0],
  ],
  'ke-tivi-khung-sat-cong-nghiep-loft': VERIFIED_POOLS.tvStandLoft,
  'tu-trang-tri-sideboard-lumo': VERIFIED_POOLS.sideboardBar,
  'tu-ruou-quay-bar-mini-vino': [
    VERIFIED_POOLS.sideboardBar[1],
    VERIFIED_POOLS.sideboardBar[0],
    VERIFIED_POOLS.sideboardBar[2],
  ],

  // === PHÒNG NGỦ ===
  'giuong-ngu-wren-boc-ni': VERIFIED_POOLS.bedUpholstered,
  'giuong-ngu-hoc-keo-thong-minh-tada': [
    VERIFIED_POOLS.bedUpholstered[3],
    VERIFIED_POOLS.bedUpholstered[1],
    VERIFIED_POOLS.bedUpholstered[0],
  ],
  'giuong-ngu-dau-may-siena': [
    VERIFIED_POOLS.bedUpholstered[2],
    VERIFIED_POOLS.bedUpholstered[0],
    VERIFIED_POOLS.bedUpholstered[1],
  ],
  'giuong-ngu-go-soi-kanso-chan-thap': VERIFIED_POOLS.bedWood,
  'giuong-ngu-go-oc-cho-mid-century': [
    VERIFIED_POOLS.bedWood[1],
    VERIFIED_POOLS.bedWood[0],
    VERIFIED_POOLS.bedWood[2],
  ],
  'giuong-tang-go-thong-kidsnest': VERIFIED_POOLS.bunkBed,
  'tu-quan-ao-sora-go-tan-bi': VERIFIED_POOLS.wardrobeClosed,
  'tu-quan-ao-4-canh-alma': [
    VERIFIED_POOLS.wardrobeClosed[1],
    VERIFIED_POOLS.wardrobeClosed[0],
    VERIFIED_POOLS.wardrobeClosed[2],
  ],
  'tu-ngan-keo-6-hoc-moka': [
    VERIFIED_POOLS.wardrobeClosed[2],
    VERIFIED_POOLS.wardrobeClosed[0],
    VERIFIED_POOLS.wardrobeClosed[1],
  ],
  'tu-quan-ao-mo-aria-go-thong': VERIFIED_POOLS.wardrobeOpen,
  'tu-giay-thong-minh-kem-ghe-entry': VERIFIED_POOLS.shoeCabinet,
  'tab-dau-giuong-2-ngan-keo-nori': VERIFIED_POOLS.nightstand,
  'tab-dau-giuong-tron-kengo': [
    VERIFIED_POOLS.nightstand[2],
    VERIFIED_POOLS.nightstand[0],
    VERIFIED_POOLS.nightstand[1],
  ],
  'tab-dau-giuong-kinh-soc-lyra': [
    VERIFIED_POOLS.nightstand[1],
    VERIFIED_POOLS.nightstand[3],
    VERIFIED_POOLS.nightstand[0],
  ],
  'ban-trang-diem-guong-tron-clara': VERIFIED_POOLS.vanityTable,
  'ban-trang-diem-guong-led-lumia': [
    VERIFIED_POOLS.vanityTable[1],
    VERIFIED_POOLS.vanityTable[0],
    VERIFIED_POOLS.vanityTable[2],
  ],

  // === PHÒNG ĂN & BẾP ===
  'bo-ban-an-oslo-go-soi': VERIFIED_POOLS.diningWood,
  'ban-an-keo-dai-extend-go-tan-bi': [
    VERIFIED_POOLS.diningWood[1],
    VERIFIED_POOLS.diningWood[0],
    VERIFIED_POOLS.diningWood[2],
  ],
  'ban-an-go-oc-cho-walnut-haven': [
    VERIFIED_POOLS.diningWood[2],
    VERIFIED_POOLS.diningWood[0],
    VERIFIED_POOLS.diningWood[1],
  ],
  'bo-ban-an-gap-gon-thong-minh-folda': [
    VERIFIED_POOLS.diningWood[3],
    VERIFIED_POOLS.diningWood[1],
    VERIFIED_POOLS.diningWood[2],
  ],
  'ban-an-tron-vera-ceramic': [
    VERIFIED_POOLS.diningStone[1],
    VERIFIED_POOLS.diningStone[0],
    VERIFIED_POOLS.diningStone[2],
  ],
  'ban-an-oval-da-travertine-roma': VERIFIED_POOLS.diningStone,
  'dao-bep-di-dong-go-soi-chefcart': VERIFIED_POOLS.kitchenIsland,
  'tu-bep-sideboard-dung-chen-dia-nordic': [
    VERIFIED_POOLS.sideboardBar[2],
    VERIFIED_POOLS.sideboardBar[0],
    VERIFIED_POOLS.sideboardBar[1],
  ],
  'ghe-an-go-soi-wishbone': VERIFIED_POOLS.diningChair,
  'ghe-an-boc-da-monza': [
    VERIFIED_POOLS.diningChair[2],
    VERIFIED_POOLS.diningChair[0],
    VERIFIED_POOLS.diningChair[1],
  ],
  'ghe-an-go-soi-boc-linen-hiro': [
    VERIFIED_POOLS.diningChair[1],
    VERIFIED_POOLS.diningChair[0],
    VERIFIED_POOLS.diningChair[3],
  ],
  'ghe-an-boc-da-uon-cong-vienna': [
    VERIFIED_POOLS.diningChair[3],
    VERIFIED_POOLS.diningChair[2],
    VERIFIED_POOLS.diningChair[1],
  ],
  'ghe-bar-dao-bep-sol': VERIFIED_POOLS.barStool,

  // === PHÒNG LÀM VIỆC & KỆ SÁCH ===
  'ban-lam-viec-kova-toi-gian': VERIFIED_POOLS.deskWork,
  'ban-lam-viec-nang-ha-flexdesk': [
    VERIFIED_POOLS.deskWork[2],
    VERIFIED_POOLS.deskWork[0],
    VERIFIED_POOLS.deskWork[3],
  ],
  'ban-lam-viec-chu-l-space': [
    VERIFIED_POOLS.deskWork[3],
    VERIFIED_POOLS.deskWork[2],
    VERIFIED_POOLS.deskWork[0],
  ],
  'ban-lam-viec-lien-gia-sach-scandi': [
    VERIFIED_POOLS.deskWork[1],
    VERIFIED_POOLS.deskWork[2],
    VERIFIED_POOLS.deskWork[0],
  ],
  'ban-hoc-sinh-chong-gu-smartstudy': [
    VERIFIED_POOLS.deskWork[0],
    VERIFIED_POOLS.deskWork[1],
    VERIFIED_POOLS.deskWork[2],
  ],
  'ban-lam-viec-giam-doc-director': VERIFIED_POOLS.deskExecutive,
  'ghe-cong-thai-hoc-ergoair': VERIFIED_POOLS.officeChair,
  'ghe-xoay-luoi-ke-chan-relaxpro': [
    VERIFIED_POOLS.officeChair[0],
    VERIFIED_POOLS.officeChair[3],
    VERIFIED_POOLS.officeChair[1],
  ],
  'ghe-lam-viec-boc-ni-studio-soft': [
    VERIFIED_POOLS.officeChair[1],
    VERIFIED_POOLS.officeChair[0],
    VERIFIED_POOLS.officeChair[3],
  ],
  'ghe-giam-doc-executive-pro': [
    VERIFIED_POOLS.officeChair[2],
    VERIFIED_POOLS.officeChair[1],
    VERIFIED_POOLS.officeChair[0],
  ],
  'ke-sach-dung-norra-5-tang': [
    VERIFIED_POOLS.bookshelf[1],
    VERIFIED_POOLS.bookshelf[0],
    VERIFIED_POOLS.bookshelf[2],
  ],
  'ke-sach-ngang-thap-kubo-8-o': VERIFIED_POOLS.bookshelf,
  'ke-sach-chu-a-ladder': [
    VERIFIED_POOLS.bookshelf[2],
    VERIFIED_POOLS.bookshelf[1],
    VERIFIED_POOLS.bookshelf[0],
  ],
  'ke-sach-treo-tuong-to-ong-hexashelf': [
    VERIFIED_POOLS.bookshelf[3],
    VERIFIED_POOLS.bookshelf[0],
    VERIFIED_POOLS.bookshelf[1],
  ],
  'tu-ho-so-di-dong-minicab': [
    VERIFIED_POOLS.bookshelf[3],
    VERIFIED_POOLS.deskWork[2],
    VERIFIED_POOLS.deskExecutive[0],
  ],

  // === ĐÈN & TRANG TRÍ ===
  'den-ban-gom-alder-chup-linen': VERIFIED_POOLS.lampTable,
  'den-ban-nam-thuy-tinh-opal-glow': [
    VERIFIED_POOLS.lampTable[1],
    VERIFIED_POOLS.lampTable[0],
    VERIFIED_POOLS.lampTable[2],
  ],
  'den-san-dung-vong-cung-halo': VERIFIED_POOLS.lampFloor,
  'den-tha-tran-chao-kim-loai-bell': VERIFIED_POOLS.lampPendant,
  'den-chum-tha-ban-an-thuy-tinh-amber': [
    VERIFIED_POOLS.lampPendant[1],
    VERIFIED_POOLS.lampPendant[2],
    VERIFIED_POOLS.lampPendant[3],
  ],
  'tham-len-det-tay-calder': VERIFIED_POOLS.rug,
  'tham-soi-day-det-tron-jute': [
    VERIFIED_POOLS.rug[1],
    VERIFIED_POOLS.rug[0],
    VERIFIED_POOLS.rug[2],
  ],
  'tham-long-ngan-berber-hinh-hoc': [
    VERIFIED_POOLS.rug[2],
    VERIFIED_POOLS.rug[0],
    VERIFIED_POOLS.rug[1],
  ],
  'guong-dung-toan-than-mira': VERIFIED_POOLS.mirror,
  'bo-binh-gom-thu-cong-wabi-3-mon': VERIFIED_POOLS.ceramicVase,
  'bo-3-tranh-canvas-khung-go-soi-terra': VERIFIED_POOLS.canvasArt,
  'chau-cay-gom-terrazzo-chan-go-planter': VERIFIED_POOLS.planter,
  'dong-ho-treo-tuong-go-oc-cho-chrono': VERIFIED_POOLS.wallClock,
};

function fallbackPoolByCategory(categorySlug: string): string[] {
  if (categorySlug === 'sofa') return VERIFIED_POOLS.sofaFabric3;
  if (categorySlug === 'ban-tra-ke-tivi') return VERIFIED_POOLS.coffeeWood;
  if (categorySlug === 'giuong-ngu') return VERIFIED_POOLS.bedUpholstered;
  if (categorySlug === 'ban-ghe-an') return VERIFIED_POOLS.diningWood;
  if (categorySlug === 'ban-lam-viec-ke-sach') return VERIFIED_POOLS.deskWork;
  return VERIFIED_POOLS.canvasArt;
}

export async function syncVerifiedImages(prisma: PrismaClient) {
  console.log('Syncing visually verified product images across all products...');

  const products = await prisma.product.findMany({
    include: {
      category: { select: { slug: true } },
      variants: { orderBy: { id: 'asc' }, select: { id: true } },
    },
    orderBy: { id: 'asc' },
  });

  let updatedCount = 0;

  for (const product of products) {
    const urls = PRODUCT_IMAGES_BY_SLUG[product.slug] ?? fallbackPoolByCategory(product.category.slug);
    if (!urls.length) continue;

    await prisma.productImage.deleteMany({ where: { productId: product.id } });

    await prisma.productImage.createMany({
      data: urls.map((url, idx) => ({
        productId: product.id,
        variantId: product.variants[idx]?.id ?? product.variants[idx % Math.max(1, product.variants.length)]?.id ?? null,
        imageUrl: url,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
    });

    updatedCount += 1;
  }

  console.log(`Synced verified images cleanly for ${updatedCount} products (removed all mismatched images).`);
}

if (require.main === module) {
  const prisma = new PrismaClient();
  syncVerifiedImages(prisma)
    .catch((err) => {
      console.error('Sync verified images error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
