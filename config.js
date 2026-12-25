// 三种难度不一样的数值放在这里,一样的放在下面的 CONFIG 里。
const VERSION = 'v0.6';   // 显示在开始页;每次发布前改成新的版本号
const DEFAULT_DIFFICULTY = 'easy';
const DEFAULT_PACKS = 'on';   // 敌对族群默认开('on')还是关('off');困难一定开
const DIFFICULTIES = {
  easy: {
    MAX_AGE: 300,               // 活多久会老死
    HUNGER_PER_SECOND: 0.5,     // 饱腹值每秒下降多少(第一代)
    STAMINA_MAX: 24,            // 精力满时能连续冲刺多少秒
    STAMINA_RECOVERY: 1,        // 不冲刺时,每秒恢复几秒的冲刺
    STAMINA_RESTART: 0.17,      // 精力用光后,恢复到上限的多少才能再冲刺(等约 4 秒)
    RABBIT_SPEED: 20,           // 兔子逃跑速度:走路 23.3,冲刺约 39.6
    RABBIT_FLEE_DISTANCE: 25,   // 郊狼靠近到这个距离,兔子就逃
    RAT_SPEED: 15,              // 老鼠逃跑速度
    OWNER_SPEED: 28,            // 狗主人追你的速度,和普通追捕者一样
    CHASER_SPEED: 28,           // 追捕者的速度:比走路(23.3)快,比冲刺(约 39.6)慢
    CHASER_LEVELS: [            // 容忍度低于 below 时出现 count 个
      { below: 30, count: 3 },
      { below: 60, count: 1 },
    ],
    BIN_RESET: 60,              // 垃圾桶翻过后多久恢复
    BIN_TOLERANCE: 3,           // 翻一次垃圾桶扣多少容忍度
    PERSON_NEAR_TOLERANCE: 1,   // 离行人太近时每秒扣多少(不管几个行人)
    PACKS_ALWAYS: false,        // 敌对族群是不是一定开着,不能关
  },
  normal: {
    MAX_AGE: 240,
    HUNGER_PER_SECOND: 0.75,
    STAMINA_MAX: 20,
    STAMINA_RECOVERY: 0.5,
    STAMINA_RESTART: 0.1,       // 等约 4 秒
    RABBIT_SPEED: 30,
    RABBIT_FLEE_DISTANCE: 35,
    RAT_SPEED: 22,
    OWNER_SPEED: 31.4,          // 比普通追捕者(28)快 12%
    CHASER_SPEED: 28,
    CHASER_LEVELS: [
      { below: 30, count: 3 },
      { below: 60, count: 1 },
    ],
    BIN_RESET: 80,
    BIN_TOLERANCE: 4,
    PERSON_NEAR_TOLERANCE: 1,
    PACKS_ALWAYS: false,
  },
  hard: {                       // 猎物跟普通一样,其他都更难
    MAX_AGE: 180,
    HUNGER_PER_SECOND: 1,
    STAMINA_MAX: 16,
    STAMINA_RECOVERY: 0.25,
    STAMINA_RESTART: 0.085,     // 等约 5.5 秒
    RABBIT_SPEED: 30,
    RABBIT_FLEE_DISTANCE: 35,
    RAT_SPEED: 22,
    OWNER_SPEED: 31.4,
    CHASER_SPEED: 31.4,
    CHASER_LEVELS: [
      { below: 80, count: 1 },
      { below: 60, count: 2 },
      { below: 40, count: 3 },
      { below: 20, count: 4 },
    ],
    BIN_RESET: 100,
    BIN_TOLERANCE: 5,
    PERSON_NEAR_TOLERANCE: 2,
    PACKS_ALWAYS: true,
  },
};

// 所有可调数值都在这里。距离单位:米;速度单位:米/秒;时间单位:秒。
const CONFIG = {
  RESULTS_URL: 'https://script.google.com/macros/s/AKfycbyENhGOOoanLFtZzdZyew7bYRMvWiNT4sWKpBmWJ9ytjc9C2min41qtMENy5B4AtgTI/exec',   // 收成绩的网址(Google 表格),空着就只存在玩家自己的电脑上
  // 郊狼
  WALK_SPEED: 23.3,        // 走路速度:西校区最宽约 1400 米,走完约 60 秒
  SPRINT_MULTIPLIER: 1.7,  // 冲刺速度 = 走路速度 × 这个数
  COYOTE_RADIUS: 2.5,      // 碰撞半径
  COYOTE_LENGTH: 9,        // 画面上的身长(比真实大,方便看清)

  // 饱腹值和寿命
  SATIETY_MAX: 100,        // 上限,也是开局的值
  SPRINT_HUNGER_MULTIPLIER: 2,  // 冲刺时下降速度 × 这个数

  // 伴侣(先遇到一只独行的郊狼,结伴后才能生幼崽)
  MATE_HOLD_TIME: 2,       // 在它旁边按住空格多久
  MATE_DISTANCE: 10,       // 多近才能结伴
  MATE_CALM_DISTANCE: 30,  // 你走到这么近,它就停下来等你
  MATE_WANDER_SPEED: 4,    // 平时闲逛的速度
  MATE_RESPAWN: 8,         // 附近没有时,隔多久出现一只
  MATE_LOST_RANGE: 160,    // 离画面超过这么远就消失
  MATE_FOLLOW_GAP: 9,      // 跟着你时离你多远
  MATE_DEN_RANGE: 14,      // 幼崽出生后,在窝周围多大范围活动
  MATE_FEED_INTERVAL: 90,  // 幼崽出生后,每隔多久替你喂一次

  // 幼崽和换代
  PUP_MIN_SATIETY: 80,     // 饱腹值到多少才能生幼崽
  PUP_MIN_AGE: 60,         // 年龄满多少秒才能生幼崽
  PUP_HOLD_TIME: 3,        // 在窝里按住空格多久
  PUP_COST: 40,            // 生一只消耗多少饱腹值
  PUP_FEEDS: 3,            // 喂几次才长大(每吃一次东西,能带一份回窝)
  HUNGER_GROWTH: 1.1,      // 每过一代,饱腹值下降速度 × 这个数

  // 互动(空格)
  INTERACT_DISTANCE: 7,    // 离食物或狗多近才能按空格

  // 兔子
  RABBIT_FOOD: 30,
  RABBIT_MAX: 3,           // 夜里同时最多几只
  RABBIT_MAX_DAY: 2,       // 白天同时最多几只
  RABBIT_RESPAWN: 8,       // 少了一只后,隔多久补一只
  RABBIT_WANDER_SPEED: 3,  // 平时闲逛的速度
  RABBIT_CALM_DISTANCE: 60,  // 逃到这个距离就停下
  RABBIT_SPAWN_RANGE: 80,  // 出现在画面外多远的范围内
  RABBIT_LOST_RANGE: 160,  // 离画面超过这么远就消失,在附近重新出现
  RABBIT_RADIUS: 1.2,      // 碰撞半径
  RABBIT_LENGTH: 5,        // 画面上的身长

  // 老鼠(在建筑和垃圾桶旁边)
  RAT_FOOD: 10,
  RAT_MAX: 2,              // 夜里附近最多几只
  RAT_MAX_HOUSING: 6,      // 在研究生宿舍区
  RAT_DAY: 0.5,            // 白天的数量 × 这个数
  RAT_RESPAWN: 6,          // 少了之后,隔多久补一只
  RAT_FLEE_DISTANCE: 18,   // 郊狼靠近到这个距离,老鼠就逃
  RAT_CALM_DISTANCE: 40,   // 逃到这个距离就停下
  RAT_WANDER_SPEED: 3,
  RAT_HOME_WALL: 6,        // 离建筑多近算老鼠的地盘
  RAT_HOME_BIN: 10,        // 离垃圾桶多近算老鼠的地盘
  RAT_RADIUS: 0.8,         // 碰撞半径
  RAT_LENGTH: 3.4,         // 画面上的身长(不含尾巴)

  // 垃圾桶
  BIN_FOOD: 20,

  // 人类容忍度
  TOLERANCE_MAX: 100,      // 上限,也是开局的值
  TOLERANCE_PER_GENERATION: 25,  // 换代时加多少
  PERSON_NEAR_DISTANCE: 12,      // 夜里离行人多近算“太近”
  PERSON_NEAR_DISTANCE_DAY: 18,  // 白天更容易被看见

  // 时间:一天有多长、几点开局、白天从几点到几点
  DAY_LENGTH: 150,         // 游戏里一天是多少秒(每只郊狼活 300 秒,正好两天)
  START_HOUR: 18,
  DAY_START: 6,
  DAY_END: 18,
  // 每小时的人流,0 到 1,从 0 点排到 23 点。是估算:校园中午最多,宿舍区傍晚到晚上最多
  CROWD: {
    campus:  [.10, .05, .05, .05, .05, .10, .20, .40, .70, .90, 1, 1, 1, 1, 1, 1, .90, .80, .60, .45, .35, .30, .20, .15],
    housing: [.40, .30, .20, .15, .15, .20, .40, .45, .30, .25, .20, .20, .25, .20, .20, .25, .40, .60, .90, 1, 1, 1, .80, .60],
  },
  HOUSING_X: 2700,         // 这条线以东(I-5 以东)算研究生宿舍区

  // 行人(只在画面附近出现,沿小路走)
  PERSON_MAX: 25,          // 人流最多时,附近最多几个
  PERSON_PATH_METERS: 120, // 附近每多少米小路有一个行人(所以树林里人少)
  PERSON_SPEED: 4,
  PERSON_SPAWN_RANGE: 160, // 出现在画面外多远的范围内
  PERSON_LOST_RANGE: 240,  // 离画面超过这么远就消失
  PERSON_SIZE: 4,          // 画面上的直径

  // 宠物狗:不能吃,会挡路。攻击后狗跑掉,主人变成追捕者
  DOG_MAX: 3,              // 人流最多时,附近最多几个遛狗的人
  DOG_MAX_HOUSING: 6,      // 在研究生宿舍区
  DOG_RESPAWN: 30,         // 赶走一只后,隔多久再出现
  DOG_BLOCK: 5,            // 你离狗不能比这更近
  DOG_FLEE_SPEED: 26,      // 被攻击后跑开的速度
  DOG_FLEE_TIME: 8,        // 跑多久后消失
  OWNER_WAIT: 2,           // 主人愣多久才开始追
  OWNER_CHASE: 40,         // 主人追多久就放弃
  DOG_LEASH: 5,            // 离主人多远
  DOG_LENGTH: 5,           // 画面上的身长

  // 追捕者(速度和出现的条件在上面的难度里)
  CHASER_SPAWN_MIN: 250,   // 出现时离郊狼多远
  CHASER_SPAWN_MAX: 500,
  CHASER_CATCH_DISTANCE: 4.5,  // 多近算碰到
  CHASER_RADIUS: 2,        // 碰撞半径
  CHASER_SIZE: 6,          // 画面上的直径

  // 敌对族群(可以在开始页关掉)。x、y 是领地中心,地图坐标;radius 是领地半径;count 是几只
  PACKS: [
    { id: 'preserve', x: 2100, y: 620, radius: 170, count: 2 },
    { id: 'muir', x: 1450, y: 1690, radius: 130, count: 2 },
    { id: 'pepper', x: 2420, y: 1600, radius: 140, count: 2 },
  ],
  PACK_NOTICE_DISTANCE: 70,  // 你在领地里、离其中一只这么近,整群就来追
  PACK_SPEED: 30,            // 比走路(23.3)快,比冲刺(约 39.6)慢
  PACK_BITE: 20,             // 咬一口扣多少饱腹值
  PACK_BITE_DISTANCE: 5,
  PACK_BITE_REST: 4,         // 咬过一口后,停多久才接着追

  // 窝(地图坐标,从地图左上角算起:x 向东,y 向南)
  // 第一个是默认的出生点;开局可以选别的,之后也可以搬过去
  DENS: [
    { id: 'snake', x: 1996, y: 1236 },
    { id: 'warren', x: 2195, y: 895 },
    { id: 'marshall', x: 1515, y: 1125 },
    { id: 'northeast', x: 2480, y: 710 },
    { id: 'garden', x: 1720, y: 2255 },
    { id: 'miramar', x: 2800, y: 1970 },
    { id: 'mesa', x: 3270, y: 1910 },
    { id: 'border', x: 3388, y: 2190 },
    { id: 'aquarium', x: 580, y: 3000 },
    { id: 'pier', x: 265, y: 3090 },
    { id: 'canyon', x: 970, y: 2760 },
  ],
  DEN_RADIUS: 7,
  MOVE_MIN_SATIETY: 50,    // 饱腹值到多少才能搬家
  MOVE_HOLD_TIME: 3,       // 在新地点按住空格多久
  MOVE_COST: 20,           // 搬一次消耗多少饱腹值
  MOVE_TOLERANCE: 15,      // 搬一次恢复多少容忍度

  // 镜头
  PIXELS_PER_METER: 4,     // 越大看得越近
  TOUCH_VIEW: 140,         // 手机屏幕短边至少看到多少米(会把上面的数调小)

  // 地名
  LABEL_BUILDING_SIZE: 13,   // 字号,像素
  LABEL_ROAD_SIZE: 12,
  LABEL_AREA_SIZE: 14,
  LABEL_WRAP: 150,           // 楼名超过多宽就换行,像素
  LABEL_ROAD_SPACING: 160,   // 同一条路每隔多少米写一次名字
  LOCATION_RANGE: 80,        // 左上角的位置:多远以内算“附近”,米

  // 小地图和大地图
  MINIMAP_WIDTH: 200,        // 小地图宽度,像素
  MAP_PLACES: ['Geisel Library', 'Price Center', 'RIMAC Arena', 'Sun God Lawn', 'Center Hall', 'Mandeville Center',
               'Jacobs Hall', 'Pepper Canyon Hall', 'Mandell Weiss Theatre', 'Open Space Preserve',
               'One Miramar Street', 'Nuevo West', 'Nuevo East', 'Mesa Nueva', 'Central Mesa Apartments', 'South Mesa Apartments',
               'Scripps Institution of Oceanography', 'Birch Aquarium', 'Scripps Pier', 'Coast Apartments'],  // 大地图上写名字的地方

  // 探索:走到过多近算探索过,米。探索积分 = 探索过的地方占整个校园(走得到的地方)的百分比
  EXPLORE_DISTANCE: 40,

  // 指向窝的箭头
  ARROW_SIZE: 16,          // 像素
  ARROW_MARGIN: 36,        // 离屏幕边缘多少像素

  // 颜色
  COLORS: {
    ground: '#d9cfb4',
    sand: '#ecdcaa',
    sea: '#5b93b5',
    grass: '#a9c97f',
    wood: '#7fa862',
    // 学院底色(半透明,盖在地面和绿地上)
    colleges: {
      revelle: 'rgba(60, 105, 225, 0.26)',
      muir: 'rgba(0, 150, 136, 0.30)',
      sixth: 'rgba(140, 80, 210, 0.28)',
      marshall: 'rgba(225, 70, 60, 0.24)',
      roosevelt: 'rgba(235, 190, 0, 0.27)',
      seventh: 'rgba(225, 70, 160, 0.26)',
      eighth: 'rgba(0, 170, 225, 0.30)',
      warren: 'rgba(245, 125, 20, 0.20)',
    },
    road: '#9a9a9a',
    path: '#efe6cf',
    building: '#8a6f5c',
    buildingEdge: '#6b5444',
    bin: '#2f6f8f',
    binEmpty: '#a3a8aa',
    person: '#3f6fd1',
    dog: '#ffffff',
    dogDark: '#2b2b2b',
    chaser: '#d8262b',
    rabbit: '#f7f3ea',
    rabbitDark: '#6f665c',
    rat: '#8d8078',
    ratDark: '#3f3732',
    den: '#4a2f1b',
    denRing: '#ffd34d',
    denSpot: 'rgba(74, 47, 27, 0.35)',   // 还没住的窝点
    pupProgress: '#ffffff',
    stamina: '#2f9e4f',
    staminaEmpty: '#b9b2a5',   // 用光后,还不能冲刺时
    coyote: '#c77a2e',
    coyoteDark: '#7a4517',
    mate: '#a89c90',
    mateDark: '#51483f',
    food: '#b3262b',
    rival: '#3b3244',
    rivalDark: '#e2553f',
    territory: 'rgba(200, 40, 40, 0.10)',
    territoryEdge: '#c0322b',
    labelBuilding: '#ffffff',
    labelBuildingEdge: '#4d3a2e',
    labelRoad: '#3b3b3b',
    labelRoadEdge: '#fbf7ea',
    labelArea: '#1f4a1c',
    labelAreaEdge: '#dcebc8',
    night: '18, 28, 70',       // 夜色
    unexplored: [25, 30, 38, 120],   // 大地图上还没探索的地方:红、绿、蓝、不透明度(0 到 255)
    outside: 'rgba(40, 45, 50, 0.6)',
    boundary: '#3a3f44',
    arrow: '#ffd34d',
  },
};
