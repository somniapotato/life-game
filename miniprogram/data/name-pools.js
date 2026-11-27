"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ISO_POOL = exports.NAME_POOLS = exports.PET_NAMES = void 0;
exports.poolKeyFor = poolKeyFor;
exports.PET_NAMES = ['皮皮', '毛毛', '糯米', '塔维'];
exports.NAME_POOLS = {
    CHN: {
        male: ['子轩', '明远', '浩然'],
        female: ['雨晴', '安宁', '思涵'],
        surname: ['林', '周', '许'],
        order: 'family-first',
    },
    JPN: {
        male: ['莲', '凑', '悠真'],
        female: ['葵', '凛', '结衣'],
        surname: ['森', '石川', '藤原'],
        order: 'family-first',
    },
    KOR: {
        male: ['道允', '俊瑞', '志浩'],
        female: ['瑞妍', '夏允', '秀雅'],
        surname: ['金', '朴', '郑'],
        order: 'family-first',
    },
    IND: {
        male: ['阿伦', '德夫', '基兰'],
        female: ['阿妮卡', '米拉', '卡维娅'],
        surname: ['奈尔', '梅塔', '拉奥'],
        order: 'given-first',
    },
    PAK: {
        male: ['阿米尔', '比拉勒', '哈姆扎'],
        female: ['萨娜', '希拉', '玛丽亚姆'],
        surname: ['汗', '阿里', '马利克'],
        order: 'given-first',
    },
    BGD: {
        male: ['拉菲', '哈桑', '伊姆兰'],
        female: ['妮拉', '法丽达', '艾莎'],
        surname: ['拉赫曼', '艾哈迈德', '卡里姆'],
        order: 'given-first',
    },
    IDN: {
        male: ['拉卡', '比马', '阿里夫'],
        female: ['阿尤', '普特丽', '德维'],
        surname: ['普拉塔马', '萨普特拉', '莱斯塔里'],
        order: 'given-first',
    },
    VNM: {
        male: ['明', '辉', '勇'],
        female: ['玲', '梅', '草'],
        surname: ['阮', '陈', '黎'],
        order: 'family-first',
    },
    THA: {
        male: ['尼兰', '阿提', '颂猜'],
        female: ['玛莉', '阿侬', '诗丽蓬'],
        surname: ['素猜', '赛唐', '猜亚'],
        order: 'given-first',
    },
    PHL: {
        male: ['保罗', '路易斯', '米格尔'],
        female: ['丽莎', '埃莱娜', '安娜'],
        surname: ['雷耶斯', '克鲁兹', '桑托斯'],
        order: 'given-first',
    },
    NGA: {
        male: ['奇迪', '通德', '埃梅卡'],
        female: ['阿达', '阿米娜', '比西'],
        surname: ['奥凯凯', '贝洛', '阿德耶米'],
        order: 'given-first',
    },
    ETH: {
        male: ['达维特', '阿贝尔', '约纳斯'],
        female: ['哈娜', '梅克德斯', '拉赫尔'],
        surname: ['贝克勒', '特斯法耶', '阿莱穆'],
        order: 'given-first',
    },
    KEN: {
        male: ['卡毛', '奥蒂诺', '彼得'],
        female: ['万吉库', '阿金尼', '玛丽'],
        surname: ['姆旺吉', '奥钦', '基普图'],
        order: 'given-first',
    },
    ARA: {
        male: ['奥马尔', '优素福', '哈利勒'],
        female: ['莱拉', '努尔', '萨尔玛'],
        surname: ['曼苏尔', '哈桑', '纳赛尔'],
        order: 'given-first',
    },
    LAT: {
        male: ['马特奥', '迭戈', '托马斯'],
        female: ['露西亚', '伊莎贝尔', '卡米拉'],
        surname: ['里维拉', '维加', '莫利纳'],
        order: 'given-first',
    },
    BRA: {
        male: ['若昂', '佩德罗', '拉斐尔'],
        female: ['玛丽娜', '贝阿特丽斯', '克拉拉'],
        surname: ['科斯塔', '阿尔梅达', '罗查'],
        order: 'given-first',
    },
    FRA: {
        male: ['朱尔', '埃米尔', '雨果'],
        female: ['莱娅', '伊内丝', '卡米耶'],
        surname: ['莫罗', '珀蒂', '洛朗'],
        order: 'given-first',
    },
    DEU: {
        male: ['卢卡斯', '费利克斯', '埃米尔'],
        female: ['米娅', '莉娜', '克拉拉'],
        surname: ['韦伯', '克莱因', '福格尔'],
        order: 'given-first',
    },
    RUS: {
        male: ['伊万', '帕维尔', '米哈伊尔'],
        female: ['安娜', '薇拉', '伊琳娜'],
        surname: ['沃尔科夫', '索科洛夫', '奥尔洛夫'],
        order: 'given-first',
    },
    ENG: {
        male: ['埃利奥特', '罗温', '诺亚'],
        female: ['艾瑞斯', '玛雅', '诺拉'],
        surname: ['里德', '克拉克', '贝内特'],
        order: 'given-first',
    },
    TUR: {
        male: ['德尼兹', '埃姆雷', '凯雷姆'],
        female: ['埃利芙', '德丽娅', '塞琳'],
        surname: ['耶尔马兹', '卡亚', '德米尔'],
        order: 'given-first',
    },
    IRN: {
        male: ['阿尔曼', '纳维德', '礼萨'],
        female: ['希琳', '内达', '米娜'],
        surname: ['法尔哈迪', '侯赛尼', '卡里米'],
        order: 'given-first',
    },
    EAP: {
        male: ['俊', '伟', '明'],
        female: ['秀', '美', '兰'],
        surname: ['李', '陈', '黄'],
        order: 'family-first',
    },
    ECA: {
        male: ['伊万', '米哈伊尔', '安德烈'],
        female: ['安娜', '卡佳', '伊莲娜'],
        surname: ['彼得罗娃', '伊万诺夫', '科瓦奇'],
        order: 'given-first',
    },
    LAC: {
        male: ['圣地亚哥', '马特奥', '迭戈'],
        female: ['索菲亚', '瓦伦蒂娜', '卡米拉'],
        surname: ['加西亚', '罗德里格斯', '马丁内斯'],
        order: 'given-first',
    },
    MENA: {
        male: ['奥马尔', '阿里', '优素福'],
        female: ['莱拉', '努尔', '玛丽亚姆'],
        surname: ['哈桑', '侯赛因', '易卜拉欣'],
        order: 'given-first',
    },
    SSA: {
        male: ['科菲', '奇迪', '塔比'],
        female: ['阿玛拉', '法图', '阿米娜'],
        surname: ['门萨', '奥卡福', '恩甘加'],
        order: 'given-first',
    },
    SAS: {
        male: ['阿尔琼', '拉胡尔', '维克拉姆'],
        female: ['阿妮塔', '卡维塔', '米拉'],
        surname: ['夏尔马', '辛格', '帕特尔'],
        order: 'given-first',
    },
    GEN: {
        male: ['亚历克斯', '诺亚', '利奥'],
        female: ['米娅', '诺拉', '艾拉'],
        surname: ['里德', '贝尔', '诺瓦克'],
        order: 'given-first',
    },
};
exports.ISO_POOL = {
    CHN: 'CHN', JPN: 'JPN', KOR: 'KOR', PRK: 'KOR',
    IND: 'IND', PAK: 'PAK', BGD: 'BGD', LKA: 'SAS', NPL: 'SAS',
    IDN: 'IDN', VNM: 'VNM', THA: 'THA', PHL: 'PHL', MYS: 'EAP', KHM: 'EAP', LAO: 'EAP', MMR: 'EAP',
    NGA: 'NGA', ETH: 'ETH', KEN: 'KEN', GHA: 'SSA', TZA: 'SSA', UGA: 'SSA', ZAF: 'SSA',
    EGY: 'ARA', SAU: 'ARA', ARE: 'ARA', DZA: 'ARA', MAR: 'ARA', TUN: 'ARA', IRQ: 'ARA', SYR: 'ARA', JOR: 'ARA', LBN: 'ARA', YEM: 'ARA', LBY: 'ARA',
    IRN: 'IRN', TUR: 'TUR',
    MEX: 'LAT', COL: 'LAT', ARG: 'LAT', CHL: 'LAT', PER: 'LAT', VEN: 'LAT', ECU: 'LAT', GTM: 'LAT', CUB: 'LAT', DOM: 'LAT', BOL: 'LAT', PRY: 'LAT', URY: 'LAT', SLV: 'LAT', HND: 'LAT', NIC: 'LAT', CRI: 'LAT', PAN: 'LAT',
    BRA: 'BRA',
    FRA: 'FRA', BEL: 'FRA',
    DEU: 'DEU', AUT: 'DEU', CHE: 'DEU',
    RUS: 'RUS', UKR: 'ECA', BLR: 'ECA', POL: 'ECA', ROU: 'ECA', CZE: 'ECA', SVK: 'ECA', HUN: 'ECA', BGR: 'ECA', SRB: 'ECA', HRV: 'ECA',
    USA: 'ENG', GBR: 'ENG', CAN: 'ENG', AUS: 'ENG', NZL: 'ENG', IRL: 'ENG',
};
function poolKeyFor(iso3, region) {
    const direct = exports.ISO_POOL[iso3];
    if (direct)
        return direct;
    if (region.includes('East Asia'))
        return 'EAP';
    if (region.includes('Europe'))
        return 'ECA';
    if (region.includes('Latin America'))
        return 'LAC';
    if (region.includes('Middle East'))
        return 'MENA';
    if (region.includes('South Asia'))
        return 'SAS';
    if (region.includes('Sub-Saharan'))
        return 'SSA';
    if (region.includes('North America'))
        return 'ENG';
    return 'GEN';
}
