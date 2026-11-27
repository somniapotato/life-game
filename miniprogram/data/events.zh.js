"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EVENT_COPY = exports.EVENTS = void 0;
const c = (label, odds, success, failure, cost) => ({
    label,
    odds,
    success,
    ...(failure ? { failure } : {}),
    ...(cost !== undefined ? { cost } : {}),
});
exports.EVENTS = [
    {
        id: 'temperament',
        min: 2,
        max: 3,
        metric: 'under5Mortality',
        choices: [
            c('沿着蚂蚁的队伍走', 1, { stats: { knowledge: 7 }, flags: ['curious'] }),
            c('向邻居挥手', 1, { stats: { relationships: 7 }, flags: ['social'] }),
            c('试着爬上花园台阶', 1, { stats: { health: 5, happiness: 3 }, flags: ['active'] }),
        ],
    },
    {
        id: 'hobby',
        min: 4,
        max: 5,
        metric: 'literacy',
        choices: [
            c('画窗外的景色', 1, { stats: { knowledge: 5, happiness: 4 }, flags: ['art'] }),
            c('在巷子里练球', 1, { stats: { health: 6 }, flags: ['sport'] }),
            c('学一小段旋律', 1, { stats: { relationships: 6 }, flags: ['music'] }),
        ],
    },
    {
        id: 'school',
        min: 6,
        max: 7,
        metric: 'primary',
        choices: [
            c('每天认真上学', 0.9, { education: 'primary', stats: { knowledge: 12 }, flags: ['school'] }, { education: 'primary', stats: { knowledge: 5, happiness: -2 }, flags: ['school'] }),
            c('先和朋友玩个够', 1, {
                education: 'primary',
                stats: { relationships: 8, happiness: 4 },
                flags: ['school'],
            }),
            c('留在家里帮忙', 1, {
                stats: { relationships: 6, health: 3 },
                flags: ['familyHelp'],
            }),
        ],
    },
    {
        id: 'friend',
        min: 8,
        max: 10,
        metric: 'primary',
        choices: [
            c('拉他一起玩', 1, { stats: { relationships: 7, happiness: 4 } }),
            c('把书借给他', 1, { stats: { knowledge: 6, relationships: 3 } }),
            c('保持一点距离', 1, { stats: { knowledge: 3, happiness: -2 } }),
        ],
    },
    {
        id: 'pet',
        min: 8,
        max: 12,
        metric: 'urban',
        choices: [
            c('带回家养', 1, { family: 'pet', stats: { happiness: 8, relationships: 3 } }, undefined, 0.02),
            c('每天喂它一次', 1, { stats: { happiness: 3 } }),
            c('告诉大人', 1, { stats: { relationships: 2, knowledge: 2 } }),
        ],
    },
    {
        id: 'exam',
        min: 11,
        max: 12,
        metric: 'secondary',
        choices: [
            c('熬夜复习', 0.72, { education: 'secondary', stats: { knowledge: 12 } }, { education: 'secondary', stats: { knowledge: 5, health: -6, happiness: -2 } }),
            c('按正常作息来', 0.6, { education: 'secondary', stats: { knowledge: 8, health: 2 } }, { education: 'secondary', stats: { knowledge: 3, happiness: -2 } }),
            c('放弃考试', 1, {
                education: 'primary',
                stats: { knowledge: -2, happiness: 3 },
                flags: ['earlyOut'],
            }),
        ],
    },
    {
        id: 'smoking',
        min: 13,
        max: 15,
        metric: 'under5Mortality',
        choices: [
            c('接过来试一口', 0.8, { stats: { happiness: 3, health: -3 }, flags: ['smoker'] }, { stats: { happiness: -2, health: -5 }, flags: ['smoker'] }),
            c('摇头拒绝', 1, { stats: { health: 2, relationships: -2 } }),
            c('劝他也别抽', 0.6, { stats: { relationships: 4, health: 1 } }, { stats: { relationships: -4, happiness: -2 } }),
        ],
    },
    {
        id: 'path',
        min: 15,
        max: 16,
        metric: 'secondary',
        choices: [
            c('继续读高中', 0.85, {
                education: 'secondary',
                stats: { knowledge: 10 },
                flags: ['highschool'],
            }, {
                education: 'secondary',
                stats: { knowledge: 4, happiness: -3 },
                flags: ['highschool'],
            }, 0.03),
            c('去读技校', 1, {
                education: 'secondary',
                stats: { knowledge: 6 },
                flags: ['tradeTraining'],
            }),
            c('跟着熟人出去打工', 1, {
                education: 'primary',
                stats: { health: -3, knowledge: 2 },
                career: 'outside',
                income: 0.35,
                flags: ['earlyWork'],
            }),
        ],
    },
    {
        id: 'field',
        min: 17,
        max: 18,
        metric: 'tertiary',
        requires: ['highschool'],
        choices: [
            c('学一门技术', 0.8, {
                education: 'tertiary',
                stats: { knowledge: 10 },
                flags: ['tech', 'university'],
            }, {
                education: 'secondary',
                stats: { knowledge: 4 },
                flags: ['tech'],
            }, 0.06),
            c('学医护', 0.75, {
                education: 'tertiary',
                stats: { knowledge: 8 },
                flags: ['careField', 'university'],
            }, {
                education: 'secondary',
                stats: { knowledge: 4 },
                flags: ['careField'],
            }, 0.05),
            c('学商科', 0.7, {
                education: 'tertiary',
                stats: { knowledge: 6, relationships: 4 },
                flags: ['businessField', 'university'],
            }, {
                education: 'secondary',
                stats: { knowledge: 3, relationships: 2 },
                flags: ['businessField'],
            }, 0.05),
        ],
    },
    {
        id: 'military',
        min: 18,
        max: 20,
        metric: 'employment',
        choices: [
            c('报名参军', 0.7, { stats: { health: 10, relationships: 5 }, flags: ['military'] }, { stats: { health: 3, happiness: -3 } }),
            c('不去', 1, { stats: { happiness: 2 } }),
            c('先问问家里人', 1, { stats: { relationships: 4, knowledge: 2 } }),
        ],
    },
    {
        id: 'firstJob',
        min: 18,
        max: 24,
        metric: 'employment',
        choices: [
            c('投大公司', 0.45, {
                career: 'services',
                income: 0.9,
                stats: { knowledge: 5, happiness: 3 },
            }, {
                career: 'outside',
                income: 0.3,
                stats: { happiness: -4 },
            }),
            c('跟着师傅学手艺', 0.75, {
                career: 'industry',
                income: 0.55,
                stats: { knowledge: 4, health: 2 },
                flags: ['tradeTraining'],
            }, {
                career: 'industry',
                income: 0.35,
                stats: { happiness: -2 },
                flags: ['tradeTraining'],
            }),
            c('自己摆个小摊', 0.6, {
                career: 'services',
                income: 0.45,
                stats: { happiness: 2 },
                flags: ['business'],
            }, {
                career: 'outside',
                income: 0.25,
                stats: { happiness: -3 },
                money: -0.03,
            }, 0.02),
        ],
    },
    {
        id: 'firstRejection',
        min: 20,
        max: 25,
        metric: 'employment',
        choices: [
            c('再试一次', 0.55, { stats: { knowledge: 5, happiness: 3 } }, { stats: { happiness: -4, relationships: 2 } }),
            c('换个方向', 1, { stats: { knowledge: 4, happiness: 1 } }),
            c('先休息一阵', 1, { stats: { health: 4, happiness: 2 } }),
        ],
    },
    {
        id: 'love',
        min: 22,
        max: 28,
        metric: 'sexRatio',
        excludes: ['partner'],
        choices: [
            c('把心意说出来', 0.6, { family: 'partner', stats: { happiness: 8, relationships: 5 } }, { stats: { happiness: -6, relationships: 2 } }),
            c('慢慢靠近', 0.75, { family: 'partner', stats: { happiness: 5, relationships: 4 } }, { stats: { happiness: -2 } }),
            c('算了，先顾自己', 1, { stats: { knowledge: 2, happiness: -2 } }),
        ],
    },
    {
        id: 'quitSmoking',
        min: 25,
        max: 40,
        metric: 'lifeMale',
        requires: ['smoker'],
        choices: [
            c('说戒就戒', 0.5, { remove: ['smoker'], stats: { health: 8, happiness: -3 } }, { stats: { health: -2, happiness: -2 } }),
            c('慢慢减量', 0.7, { remove: ['smoker'], stats: { health: 4 } }, { stats: { health: -2 } }),
            c('不戒了', 1, { stats: { happiness: 2, health: -3 } }),
        ],
    },
    {
        id: 'home',
        min: 26,
        max: 35,
        metric: 'gdpPpp',
        choices: [
            c('贷款买一套', 0.8, {
                money: -1.5,
                stats: { happiness: 6 },
                flags: ['home'],
            }, {
                money: -1.2,
                stats: { happiness: -2 },
                flags: ['home'],
            }),
            c('继续租房', 1, { money: 0.05, stats: { happiness: 1 } }),
            c('回老家盖房', 1, {
                money: -0.6,
                urban: false,
                stats: { happiness: 4, relationships: 5 },
                flags: ['home'],
            }),
        ],
    },
    {
        id: 'child',
        min: 26,
        max: 38,
        metric: 'fertility',
        excludes: ['parent'],
        choices: [
            c('要一个孩子', 0.9, {
                family: 'child',
                money: -0.15,
                stats: { happiness: 7, relationships: 4 },
                flags: ['parent'],
            }, { money: -0.1, stats: { happiness: -3 } }),
            c('再等等', 1, { money: 0.05, stats: { happiness: 1 } }),
            c('不要孩子', 1, { money: 0.1, stats: { happiness: 2 } }),
        ],
    },
    {
        id: 'promotion',
        min: 28,
        max: 45,
        metric: 'employment',
        choices: [
            c('主动争取', 0.5, { incomeMul: 1.35, stats: { knowledge: 5, health: -4 } }, { incomeMul: 1.05, stats: { happiness: -5, health: -3 } }),
            c('维持现状', 1, { incomeMul: 1.08, stats: { happiness: 2 } }),
            c('跳槽', 0.6, { incomeMul: 1.25, stats: { knowledge: 3, relationships: -2 } }, { incomeMul: 0.95, stats: { happiness: -4 } }),
        ],
    },
    {
        id: 'business',
        min: 30,
        max: 45,
        metric: 'gdpPpp',
        excludes: ['business'],
        choices: [
            c('开一家小店', 0.6, {
                income: 1.1,
                money: -0.3,
                stats: { health: -4, happiness: 3 },
                flags: ['business'],
            }, {
                income: 0.4,
                money: -0.5,
                stats: { happiness: -5 },
                flags: ['business'],
            }),
            c('和朋友合伙', 0.55, {
                income: 0.9,
                money: -0.2,
                stats: { relationships: 3 },
                flags: ['business'],
            }, {
                income: 0.35,
                money: -0.4,
                stats: { relationships: -5, happiness: -3 },
                flags: ['business'],
            }),
            c('继续打工', 1, { incomeMul: 1.05, stats: { happiness: 1 } }),
        ],
    },
    {
        id: 'disaster',
        min: 30,
        max: 60,
        metric: 'under5Mortality',
        choices: [
            c('先撤到安全的地方', 1, {
                money: -0.1,
                stats: { health: 3, happiness: -3, relationships: 2 },
            }),
            c('先去帮邻居', 0.7, { stats: { relationships: 8, happiness: 4, health: -6 } }, { money: -0.2, stats: { health: -12, relationships: 3 } }),
            c('回去抢出家当', 0.5, { money: 0.15, stats: { health: -8 } }, { money: -0.6, stats: { health: -10, happiness: -5 } }),
        ],
    },
    {
        id: 'debt',
        min: 25,
        max: 55,
        metric: 'gdpPpp',
        requires: ['debt'],
        choices: [
            c('找亲友借钱周转', 0.6, { money: 0.4, stats: { happiness: -2 } }, { money: -0.2, stats: { relationships: -4 } }),
            c('和债主协商', 0.7, { money: 0.2, stats: { knowledge: 3 } }, { money: -0.1, stats: { happiness: -3 } }),
            c('卖掉一些东西', 1, { money: 0.25, stats: { happiness: -3 } }),
        ],
    },
    {
        id: 'illness',
        min: 35,
        max: 70,
        metric: 'lifeMale',
        choices: [
            c('去大医院', 0.7, { money: -0.4, stats: { health: 8 } }, { money: -0.5, stats: { health: -10 }, flags: ['chronic'] }),
            c('先扛一扛', 0.4, { stats: { health: 2 } }, { stats: { health: -12 }, flags: ['chronic'] }),
            c('试试偏方', 0.3, { money: -0.05, stats: { health: 3 } }, { money: -0.1, stats: { health: -8, happiness: -3 } }),
        ],
    },
    {
        id: 'careParent',
        min: 40,
        max: 60,
        metric: 'lifeFemale',
        requires: ['parentAlive'],
        choices: [
            c('接回家里照顾', 0.8, { money: -0.2, stats: { relationships: 8, health: -5 } }, { money: -0.25, stats: { relationships: 3, health: -8 } }),
            c('请一位护工', 1, { money: -0.4, stats: { relationships: 3 } }),
            c('送去养老院', 1, {
                money: -0.25,
                stats: { relationships: -3, happiness: -2 },
            }),
        ],
    },
    {
        id: 'relationship',
        min: 35,
        max: 55,
        metric: 'fertility',
        requires: ['partner'],
        choices: [
            c('坐下来认真谈', 0.65, { stats: { relationships: 6, happiness: 4 } }, { remove: ['partner', 'partnerAlive'], stats: { happiness: -8, relationships: -4 } }),
            c('先冷静一段时间', 0.5, { stats: { relationships: 2, happiness: -2 } }, { remove: ['partner', 'partnerAlive'], stats: { happiness: -6 } }),
            c('分开', 1, { remove: ['partner', 'partnerAlive'], money: -0.1, stats: { happiness: -5, relationships: -2 } }),
        ],
    },
    {
        id: 'retrain',
        min: 35,
        max: 50,
        metric: 'tertiary',
        choices: [
            c('学一门新技能', 0.7, { money: -0.1, incomeMul: 1.15, stats: { knowledge: 8 } }, { money: -0.08, stats: { knowledge: 3, happiness: -3 } }),
            c('考一个证书', 0.65, { money: -0.05, incomeMul: 1.1, stats: { knowledge: 5 } }, { money: -0.05, stats: { happiness: -2 } }),
            c('维持现状', 1, { stats: { happiness: 1 } }),
        ],
    },
    {
        id: 'checkup',
        min: 40,
        max: 65,
        metric: 'lifeFemale',
        choices: [
            c('做一次全面体检', 0.85, { money: -0.03, stats: { health: 4 } }, { stats: { health: -2 }, flags: ['chronic'] }),
            c('只查最担心的一项', 0.7, { money: -0.01, stats: { health: 2 } }, {
                stats: { health: -3 },
            }),
            c('不查了', 1, { money: 0.01, stats: { health: -3, happiness: 1 } }),
        ],
    },
    {
        id: 'launchChild',
        min: 45,
        max: 60,
        metric: 'fertility',
        requires: ['parent'],
        choices: [
            c('支持孩子去远方', 1, {
                money: -0.1,
                stats: { relationships: 6, happiness: 3 },
            }),
            c('希望孩子留在身边', 0.6, { stats: { relationships: 2, happiness: -1 } }, { stats: { relationships: -6, happiness: -4 } }),
            c('给孩子一笔启动钱', 1, {
                money: -0.3,
                stats: { relationships: 8, happiness: 2 },
            }),
        ],
    },
    {
        id: 'retirement',
        min: 60,
        max: 65,
        metric: 'lifeMale',
        choices: [
            c('继续干下去', 1, { incomeMul: 0.7, stats: { health: -4, happiness: -1 } }),
            c('彻底退下来', 1, { incomeMul: 0.35, stats: { health: 6, happiness: 4 } }),
            c('半退，做点轻松的', 1, { incomeMul: 0.5, stats: { health: 2, happiness: 2 } }),
        ],
    },
    {
        id: 'pension',
        min: 65,
        max: 70,
        metric: 'gdpPpp',
        choices: [
            c('提前把养老金规划好', 0.8, { money: 0.5, stats: { happiness: 3 } }, { money: 0.1, stats: { happiness: -1 } }),
            c('主要靠子女', 1, { money: 0.15, stats: { relationships: 3, happiness: -1 } }),
            c('继续做点小活', 1, { money: 0.25, stats: { health: -3, happiness: 1 } }),
        ],
    },
    {
        id: 'community',
        min: 60,
        max: 75,
        metric: 'urban',
        choices: [
            c('去参加', 1, { stats: { relationships: 7, happiness: 5, health: 2 } }),
            c('在边上看', 1, { stats: { happiness: 1 } }),
            c('干脆组织起来', 0.7, { stats: { relationships: 10, happiness: 6, health: -2 } }, { stats: { relationships: 2, happiness: -4 } }),
        ],
    },
    {
        id: 'mobility',
        min: 70,
        max: 85,
        metric: 'lifeFemale',
        choices: [
            c('搬去和子女住', 0.75, { stats: { relationships: 5, happiness: 2, health: 2 } }, { stats: { relationships: -4, happiness: -3 } }),
            c('把家里改造一下', 1, { money: -0.25, stats: { health: 3, happiness: 2 } }),
            c('请人上门照顾', 1, { money: -0.35, stats: { health: 5, relationships: 1 } }),
        ],
    },
    {
        id: 'legacy',
        min: 75,
        max: 90,
        metric: 'literacy',
        choices: [
            c('把想说的写下来', 1, { stats: { happiness: 6, knowledge: 3 } }),
            c('教年轻人一点东西', 1, { stats: { relationships: 6, happiness: 4 } }),
            c('什么也不折腾', 1, { stats: { happiness: 2, health: 1 } }),
        ],
    },
    {
        id: 'companion',
        min: 70,
        max: 90,
        metric: 'lifeFemale',
        requires: ['partnerAlive'],
        choices: [
            c('多陪陪对方', 1, { stats: { relationships: 8, happiness: 6, health: 1 } }),
            c('各过各的', 1, { stats: { relationships: -3, happiness: -2 } }),
            c('一起做点新鲜事', 0.7, { stats: { happiness: 8, relationships: 5, health: 2 } }, { stats: { health: -3, happiness: -2 } }),
        ],
    },
    {
        id: 'lateCare',
        min: 80,
        max: 95,
        metric: 'lifeFemale',
        choices: [
            c('请护工', 1, { money: -0.4, stats: { health: 5, happiness: 2 } }),
            c('去养老院', 1, {
                money: -0.3,
                stats: { health: 2, relationships: -2, happiness: -1 },
            }),
            c('让子女照顾', 0.6, { stats: { relationships: 3, health: 2, happiness: 1 } }, { stats: { relationships: -4, happiness: -3 } }),
        ],
    },
    {
        id: 'century',
        min: 95,
        max: 110,
        metric: 'lifeFemale',
        choices: [
            c('许个愿', 1, { stats: { happiness: 8 } }),
            c('回望这一生', 1, { stats: { happiness: 5, knowledge: 3 } }),
            c('安安静静坐一会儿', 1, { stats: { health: 2, happiness: 3 } }),
        ],
    },
];
exports.EVENT_COPY = {
    temperament: {
        title: '门开着',
        story: '邻居家的小木门没有关。你站在门口，世界忽然比厨房大了许多。',
        after: '一个小小的偏好开始成形。',
    },
    hobby: {
        title: '属于自己的下午',
        story: '三位邻居愿意教你一点东西，晚餐前只来得及选一样。',
        after: '你找到了一件可以反复回去的小事。',
    },
    school: {
        title: '第一次走进教室',
        story: '教室里坐满了陌生的小孩。老师在黑板上写下第一个字。',
        after: '上学的日子就这样开始了。',
    },
    friend: {
        title: '新来的同学',
        story: '班里转来一个不太说话的同学，课间一个人坐在操场边。',
        after: '你们之间多了一点什么。',
    },
    pet: {
        title: '门口的流浪狗',
        story: '一只瘦瘦的狗在门口徘徊，雨把它的毛打湿了。它抬头看你。',
        after: '家里多了一个会等你回来的成员。',
    },
    exam: {
        title: '升学考试',
        story: '考试前一周，桌上堆着没做完的卷子。窗外的人都在过暑假。',
        after: '成绩单发下来，你的人生拐了一个小弯。',
    },
    smoking: {
        title: '递过来的烟',
        story: '放学后的巷子里，同学把一包烟递到你面前，说就试一口。',
        after: '有些习惯从很轻的一口开始。',
    },
    path: {
        title: '初中毕业',
        story: '成绩出来了。继续读高中、去技校、还是跟着熟人出去打工，家里让你自己拿主意。',
        after: '你选了一条当时看起来最合适的路。',
    },
    field: {
        title: '填志愿',
        story: '志愿表摊在桌上。技术、医护、商科，每一栏都通往不同的城市和作息。',
        after: '你在纸上写下了自己的方向。',
    },
    military: {
        title: '征兵通知',
        story: '社区贴出征兵通知。你站在告示前，想象了一下穿军装的样子。',
        after: '这个决定改变了几年的生活节奏。',
    },
    firstJob: {
        title: '第一份工作',
        story: '毕业后的第一份工作，决定了你未来几年每天醒来的时间。',
        after: '你开始靠自己的收入生活。',
    },
    firstRejection: {
        title: '被拒绝',
        story: '你准备了很久的机会，最后只收到一句「很遗憾」。',
        after: '被拒绝的感觉，比想象中留得久。',
    },
    love: {
        title: '心动',
        story: '有个人让你开始留意天气、衣服和下班的时间。',
        after: '你们的关系往前走了一步。',
    },
    quitSmoking: {
        title: '戒烟',
        story: '早上起床时你咳了很久。抽屉里还剩半包烟。',
        after: '身体记住的，往往比意志更久。',
    },
    home: {
        title: '住哪里',
        story: '房租又涨了。你开始认真想，是不是该有一个自己的地方。',
        after: '你有了一个可以回去的地址。',
    },
    child: {
        title: '要不要孩子',
        story: '你们坐在餐桌前，把这个话题翻来覆去说了很多遍。',
        after: '家里的人口和开销都变了。',
    },
    promotion: {
        title: '升职的机会',
        story: '部门空出一个位置。有人劝你争取，也有人劝你别出头。',
        after: '你的收入和作息都跟着变了。',
    },
    business: {
        title: '做点自己的生意',
        story: '你算了一笔账，发现如果自己干，也许能多一点主动权。',
        after: '你开始为自己而不是为工资工作。',
    },
    disaster: {
        title: '天灾',
        story: '暴雨连着下了几天，水漫进巷子。广播让大家尽快撤离。',
        after: '有些东西被保住了，有些没有。',
    },
    debt: {
        title: '债务',
        story: '账本上的数字越来越难看。电话响起时，你不太想接。',
        after: '你开始学着和钱谈判。',
    },
    illness: {
        title: '身体报警',
        story: '这段时间总是乏力。你拖着没去医院，直到某个晚上疼得睡不着。',
        after: '身体用它自己的方式提醒了你。',
    },
    careParent: {
        title: '父母老了',
        story: '母亲在电话里说没事，但你听出她走路的声音变了。',
        after: '照顾和被照顾的位置，慢慢换了。',
    },
    relationship: {
        title: '关系里的裂缝',
        story: '你们已经很久没有认真说过话。小事也能吵起来。',
        after: '你们必须决定，是修补还是放手。',
    },
    retrain: {
        title: '再学一次',
        story: '行业在变。你发现几年前的经验，已经不够用了。',
        after: '你重新坐回了课桌前。',
    },
    checkup: {
        title: '体检报告',
        story: '体检中心打来电话，说有几项指标需要复查。',
        after: '你开始更认真地对待身体的信号。',
    },
    launchChild: {
        title: '孩子要走了',
        story: '孩子收拾好行李，说想去更远的地方生活。',
        after: '家里的房间空了一间。',
    },
    retirement: {
        title: '退休',
        story: '工作证交回去的那天，你忽然不知道明天几点起床。',
        after: '时间重新回到了你手里。',
    },
    pension: {
        title: '养老金',
        story: '你开始计算每个月的固定收入，够不够覆盖药费和日常。',
        after: '你为晚年做了一次安排。',
    },
    community: {
        title: '社区活动',
        story: '社区中心贴出活动通知，缺一个帮忙的人。',
        after: '你重新认识了楼里的邻居。',
    },
    mobility: {
        title: '行动变慢了',
        story: '楼梯开始变得难走。你不得不考虑换一种住法。',
        after: '你为日常行动做了一点调整。',
    },
    legacy: {
        title: '留下什么',
        story: '你开始想，自己这一生有没有什么值得留下来。',
        after: '你把一些东西交给了后来的人。',
    },
    companion: {
        title: '老伴',
        story: '你们一起过了很多年。有些话不必说，有些话再不说就晚了。',
        after: '你们又一起走过了一段。',
    },
    lateCare: {
        title: '需要人照顾了',
        story: '一些以前很简单的事，现在需要别人帮忙。',
        after: '你接受了别人的照顾。',
    },
    century: {
        title: '很长的一生',
        story: '你已经活得比大多数人都久。窗外的树换了很多次叶子。',
        after: '你安静地坐了一会儿。',
    },
};
