const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const heroList = document.getElementById("heroList");
const statsEl = document.getElementById("stats");
const upgradeList = document.getElementById("upgradeList");
const roomList = document.getElementById("roomList");
const itemList = document.getElementById("itemList");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const overlayBtn = document.getElementById("overlayBtn");
const touchButtons = document.querySelectorAll("[data-touch-key], [data-touch-action]");

const W = canvas.width;
const H = canvas.height;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const now = () => performance.now();

const HEROES = [
  {
    id: "knight",
    name: "铁剑骑士",
    color: "#6fb7ff",
    hp: 130,
    speed: 2.5,
    cooldown: 430,
    desc: "挥砍大剑，前方大范围重击。",
    attack: "arc"
  },
  {
    id: "archer",
    name: "荒野游侠",
    color: "#6fd68a",
    hp: 92,
    speed: 3.0,
    cooldown: 360,
    desc: "远程箭矢，可穿透一名敌人。",
    attack: "arrow"
  },
  {
    id: "mage",
    name: "星火法师",
    color: "#b878ff",
    hp: 82,
    speed: 2.35,
    cooldown: 680,
    desc: "爆裂法球，命中后造成范围伤害。",
    attack: "orb"
  },
  {
    id: "rogue",
    name: "影刃盗贼",
    color: "#f08ac1",
    hp: 86,
    speed: 3.35,
    cooldown: 300,
    desc: "短距离突刺，瞬间贴近并连击。",
    attack: "dash"
  },
  {
    id: "guardian",
    name: "岩盾守卫",
    color: "#f3c969",
    hp: 160,
    speed: 2.05,
    cooldown: 560,
    desc: "盾击击退敌人，防御减伤更高。",
    attack: "bash"
  },
  {
    id: "alchemist",
    name: "瓶火炼金师",
    color: "#ff9a5f",
    hp: 100,
    speed: 2.65,
    cooldown: 610,
    desc: "投掷燃烧瓶，留下短暂火焰区域。",
    attack: "bomb"
  },
  {
    id: "gunner",
    name: "雷铳猎人",
    color: "#8fd7ff",
    hp: 96,
    speed: 2.85,
    cooldown: 520,
    desc: "三连散射弹，适合中距离压制。",
    attack: "spread"
  },
  {
    id: "warlock",
    name: "血契术士",
    color: "#d96a8a",
    hp: 88,
    speed: 2.45,
    cooldown: 620,
    desc: "血魂弹命中后回复少量生命。",
    attack: "leech"
  },
  {
    id: "engineer",
    name: "机关工匠",
    color: "#9bd06a",
    hp: 108,
    speed: 2.55,
    cooldown: 700,
    desc: "投放延时地雷，爆炸造成范围伤害。",
    attack: "mine"
  },
  {
    id: "sister",
    name: "圣铃修女",
    color: "#fff0a8",
    hp: 112,
    speed: 2.4,
    cooldown: 760,
    desc: "释放环形圣铃波，近身清场能力强。",
    attack: "ring"
  }
];

const HERO_SKILLS = {
  knight: { name: "王者旋斩", cooldown: 5200, defense: "格挡" },
  archer: { name: "箭雨齐射", cooldown: 4600, defense: "翻滚" },
  mage: { name: "星火新星", cooldown: 6200, defense: "闪现" },
  rogue: { name: "影舞连斩", cooldown: 4200, defense: "影步" },
  guardian: { name: "堡垒震荡", cooldown: 6500, defense: "举盾" },
  alchemist: { name: "炼金爆桶", cooldown: 5600, defense: "烟雾闪避" },
  gunner: { name: "雷铳扫射", cooldown: 5000, defense: "战术翻滚" },
  warlock: { name: "血契爆发", cooldown: 6400, defense: "血盾" },
  engineer: { name: "机关雷阵", cooldown: 6200, defense: "机械格挡" },
  sister: { name: "圣铃庇护", cooldown: 6800, defense: "圣盾" }
};

const HERO_SPRITE_INDEX = Object.fromEntries(HEROES.map((hero, index) => [hero.id, index]));
const heroSprites = new Image();
let heroSpritesReady = false;
heroSprites.onload = () => { heroSpritesReady = true; };
heroSprites.src = "assets/hero-sprites.svg";

const STORAGE_KEY = "retroRoguelikeSaveV2";
const DEFAULT_UNLOCKED = ["knight", "archer", "mage", "rogue"];

function loadMeta() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      highScore: Number(saved.highScore || 0),
      unlocked: Array.isArray(saved.unlocked) ? saved.unlocked : [...DEFAULT_UNLOCKED]
    };
  } catch {
    return { highScore: 0, unlocked: [...DEFAULT_UNLOCKED] };
  }
}

function saveMeta() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.meta));
}

function unlockHero(heroId) {
  if (!state.meta.unlocked.includes(heroId)) {
    state.meta.unlocked.push(heroId);
    saveMeta();
    renderHeroes();
  }
}

const ROOM_TYPES = {
  normal: { name: "普通战斗", icon: "⚔", color: "#e55b5b", desc: "标准敌群，奖励稳定。" },
  elite: { name: "精英战斗", icon: "◆", color: "#ffb14a", desc: "敌人更强，装备掉落率更高。" },
  event: { name: "随机事件", icon: "?", color: "#b878ff", desc: "无战斗，触发一次高风险或高收益事件。" },
  treasure: { name: "宝藏房", icon: "$", color: "#f3c969", desc: "无战斗，直接获得装备或回复。" },
  boss: { name: "Boss 房", icon: "!", color: "#ff4f6d", desc: "每 5 关出现，击败后必定获得强力被动。" }
};

const ITEM_SPECS = [
  { id: "wolf_fang", name: "狼牙项链", rarity: "rare", text: "攻击力 +15%", effects: [["damage", 1.15]] },
  { id: "wind_boots", name: "疾风绑腿", rarity: "common", text: "移动速度 +10%", effects: [["speed", 1.1]] },
  { id: "turtle_shell", name: "龟壳护符", rarity: "common", text: "防御减伤 +6%", effects: [["defense", 0.06]] },
  { id: "pierce_needles", name: "穿刺针袋", rarity: "rare", text: "投射物伤害 +20%", effects: [["projectile", 1.2]] },
  { id: "ember_core", name: "余烬核心", rarity: "rare", text: "范围与火焰伤害 +18%", effects: [["area", 1.18]] },
  { id: "rift_hourglass", name: "裂隙沙漏", rarity: "rare", text: "攻击冷却 -10%", effects: [["cooldown", 0.9]] },
  { id: "lucky_coin", name: "盗贼幸运币", rarity: "common", text: "装备掉落率 +15%", effects: [["luck", 0.15]] },
  { id: "ruby_heart", name: "红晶心脏", rarity: "common", text: "最大生命 +20，并回复 20", effects: [["hp", 20], ["heal", 20]] },
  { id: "echo_mirror", name: "回声魔镜", rarity: "legendary", text: "攻击力 +25%，最大生命 -10", effects: [["damage", 1.25], ["hp", -10]] },
  { id: "under_crown", name: "地下王冠", rarity: "legendary", text: "得分收益 +50%，Boss 额外掉落", effects: [["score", 1.5], ["bossLoot", 1]] },
  { id: "ashen_blade", name: "灰烬短刀", rarity: "common", text: "攻击力 +8%", effects: [["damage", 1.08]] },
  { id: "bronze_ring", name: "青铜指环", rarity: "common", text: "最大生命 +12", effects: [["hp", 12]] },
  { id: "glass_arrow", name: "玻璃箭簇", rarity: "common", text: "投射物伤害 +10%", effects: [["projectile", 1.1]] },
  { id: "cinder_oil", name: "燃烬油瓶", rarity: "common", text: "范围伤害 +10%", effects: [["area", 1.1]] },
  { id: "old_map", name: "旧地牢图", rarity: "common", text: "装备掉落率 +8%", effects: [["luck", 0.08]] },
  { id: "bone_guard", name: "骨片护手", rarity: "common", text: "防御减伤 +4%，攻击力 +4%", effects: [["defense", 0.04], ["damage", 1.04]] },
  { id: "rat_tail", name: "鼠尾腰带", rarity: "common", text: "移动速度 +6%，装备掉落率 +5%", effects: [["speed", 1.06], ["luck", 0.05]] },
  { id: "iron_lung", name: "铁肺护符", rarity: "common", text: "最大生命 +18", effects: [["hp", 18]] },
  { id: "quick_glove", name: "快手手套", rarity: "common", text: "攻击冷却 -6%", effects: [["cooldown", 0.94]] },
  { id: "tin_badge", name: "锡制徽章", rarity: "common", text: "得分收益 +10%", effects: [["score", 1.1]] },
  { id: "moon_splinter", name: "月光裂片", rarity: "rare", text: "攻击力 +12%，攻击冷却 -5%", effects: [["damage", 1.12], ["cooldown", 0.95]] },
  { id: "storm_capacitor", name: "风暴电容", rarity: "rare", text: "投射物伤害 +18%，移动速度 +5%", effects: [["projectile", 1.18], ["speed", 1.05]] },
  { id: "saint_bell", name: "圣铃坠饰", rarity: "rare", text: "范围伤害 +16%，回复 16 生命", effects: [["area", 1.16], ["heal", 16]] },
  { id: "black_pearl", name: "黑珍珠", rarity: "rare", text: "攻击力 +18%，防御减伤 -3%", effects: [["damage", 1.18], ["defense", -0.03]] },
  { id: "wyrm_scale", name: "幼龙鳞片", rarity: "rare", text: "防御减伤 +8%，最大生命 +10", effects: [["defense", 0.08], ["hp", 10]] },
  { id: "hunter_scope", name: "猎手瞄具", rarity: "rare", text: "投射物伤害 +25%", effects: [["projectile", 1.25]] },
  { id: "witch_salt", name: "女巫盐袋", rarity: "rare", text: "装备掉落率 +20%，最大生命 -6", effects: [["luck", 0.2], ["hp", -6]] },
  { id: "clock_spring", name: "钟表发条", rarity: "rare", text: "攻击冷却 -14%", effects: [["cooldown", 0.86]] },
  { id: "blood_chalice", name: "血银圣杯", rarity: "rare", text: "攻击力 +10%，最大生命 +16", effects: [["damage", 1.1], ["hp", 16]] },
  { id: "obsidian_lens", name: "黑曜透镜", rarity: "rare", text: "范围伤害 +24%", effects: [["area", 1.24]] },
  { id: "sun_coin", name: "太阳金币", rarity: "rare", text: "得分收益 +25%，装备掉落率 +5%", effects: [["score", 1.25], ["luck", 0.05]] },
  { id: "phantom_cloak", name: "幻影披风", rarity: "rare", text: "移动速度 +14%，防御减伤 +3%", effects: [["speed", 1.14], ["defense", 0.03]] },
  { id: "magma_bead", name: "熔岩念珠", rarity: "rare", text: "范围伤害 +15%，攻击力 +8%", effects: [["area", 1.15], ["damage", 1.08]] },
  { id: "hawk_feather", name: "鹰羽护符", rarity: "rare", text: "移动速度 +18%", effects: [["speed", 1.18]] },
  { id: "deep_orb", name: "深井魔珠", rarity: "rare", text: "投射物伤害 +12%，范围伤害 +12%", effects: [["projectile", 1.12], ["area", 1.12]] },
  { id: "giant_tooth", name: "巨人断齿", rarity: "rare", text: "攻击力 +22%，移动速度 -4%", effects: [["damage", 1.22], ["speed", 0.96]] },
  { id: "silver_needle", name: "银线针", rarity: "rare", text: "攻击冷却 -8%，投射物伤害 +8%", effects: [["cooldown", 0.92], ["projectile", 1.08]] },
  { id: "thorn_corset", name: "荆棘束腰", rarity: "rare", text: "防御减伤 +10%，攻击力 +5%", effects: [["defense", 0.1], ["damage", 1.05]] },
  { id: "crystal_spur", name: "水晶马刺", rarity: "rare", text: "移动速度 +10%，攻击冷却 -6%", effects: [["speed", 1.1], ["cooldown", 0.94]] },
  { id: "grave_candle", name: "墓烛", rarity: "rare", text: "装备掉落率 +12%，范围伤害 +10%", effects: [["luck", 0.12], ["area", 1.1]] },
  { id: "void_heart", name: "虚空心脏", rarity: "legendary", text: "攻击力 +30%，防御减伤 +8%", effects: [["damage", 1.3], ["defense", 0.08]] },
  { id: "dragon_eye", name: "古龙之眼", rarity: "legendary", text: "投射物伤害 +35%，范围伤害 +20%", effects: [["projectile", 1.35], ["area", 1.2]] },
  { id: "time_crown", name: "时王冠冕", rarity: "legendary", text: "攻击冷却 -22%，得分收益 +20%", effects: [["cooldown", 0.78], ["score", 1.2]] },
  { id: "saint_reliquary", name: "圣骨匣", rarity: "legendary", text: "最大生命 +45，防御减伤 +10%", effects: [["hp", 45], ["defense", 0.1]] },
  { id: "demon_contract", name: "恶魔契约", rarity: "legendary", text: "攻击力 +45%，最大生命 -25", effects: [["damage", 1.45], ["hp", -25]] },
  { id: "golden_engine", name: "黄金机关心", rarity: "legendary", text: "攻击冷却 -15%，投射物伤害 +20%", effects: [["cooldown", 0.85], ["projectile", 1.2]] },
  { id: "star_shell", name: "星壳", rarity: "legendary", text: "范围伤害 +35%，防御减伤 +6%", effects: [["area", 1.35], ["defense", 0.06]] },
  { id: "fate_deck", name: "命运纸牌", rarity: "legendary", text: "装备掉落率 +35%，得分收益 +35%", effects: [["luck", 0.35], ["score", 1.35]] },
  { id: "king_grail", name: "王之圣杯", rarity: "legendary", text: "Boss 额外掉落，最大生命 +25", effects: [["bossLoot", 1], ["hp", 25]] },
  { id: "meteor_brand", name: "陨星烙印", rarity: "legendary", text: "攻击力 +20%，范围伤害 +25%", effects: [["damage", 1.2], ["area", 1.25]] },
  { id: "moss_charm", name: "苔藓符", rarity: "common", text: "回复 18 生命", effects: [["heal", 18]] },
  { id: "rusty_spike", name: "锈刺", rarity: "common", text: "攻击力 +6%，投射物伤害 +6%", effects: [["damage", 1.06], ["projectile", 1.06]] },
  { id: "linen_wrap", name: "亚麻绷带", rarity: "common", text: "最大生命 +8，回复 12", effects: [["hp", 8], ["heal", 12]] },
  { id: "coal_ring", name: "煤灰戒", rarity: "common", text: "范围伤害 +8%，攻击力 +4%", effects: [["area", 1.08], ["damage", 1.04]] },
  { id: "sparrow_pin", name: "麻雀胸针", rarity: "common", text: "移动速度 +8%", effects: [["speed", 1.08]] },
  { id: "copper_watch", name: "铜怀表", rarity: "common", text: "攻击冷却 -5%", effects: [["cooldown", 0.95]] },
  { id: "guard_token", name: "守门人木牌", rarity: "common", text: "防御减伤 +5%", effects: [["defense", 0.05]] },
  { id: "blue_mushroom", name: "蓝伞菇", rarity: "common", text: "最大生命 +14，移动速度 +3%", effects: [["hp", 14], ["speed", 1.03]] },
  { id: "broken_medal", name: "裂纹勋章", rarity: "common", text: "得分收益 +15%", effects: [["score", 1.15]] },
  { id: "tiny_totem", name: "小图腾", rarity: "common", text: "装备掉落率 +10%", effects: [["luck", 0.1]] },
  { id: "scarlet_thread", name: "猩红丝线", rarity: "rare", text: "攻击力 +14%，回复 10", effects: [["damage", 1.14], ["heal", 10]] },
  { id: "mercury_boot", name: "水银靴", rarity: "rare", text: "移动速度 +15%，攻击冷却 -4%", effects: [["speed", 1.15], ["cooldown", 0.96]] },
  { id: "bone_flute", name: "骨笛", rarity: "rare", text: "范围伤害 +12%，装备掉落率 +12%", effects: [["area", 1.12], ["luck", 0.12]] },
  { id: "mirror_shard", name: "镜面碎片", rarity: "rare", text: "投射物伤害 +15%，得分收益 +12%", effects: [["projectile", 1.15], ["score", 1.12]] },
  { id: "grave_armor", name: "墓铠片", rarity: "rare", text: "防御减伤 +12%，移动速度 -3%", effects: [["defense", 0.12], ["speed", 0.97]] },
  { id: "ruby_trigger", name: "红宝扳机", rarity: "rare", text: "攻击冷却 -9%，攻击力 +9%", effects: [["cooldown", 0.91], ["damage", 1.09]] },
  { id: "silver_apple", name: "银苹果", rarity: "rare", text: "最大生命 +28，回复 18", effects: [["hp", 28], ["heal", 18]] },
  { id: "smoke_bottle", name: "烟幕瓶", rarity: "rare", text: "移动速度 +12%，防御减伤 +6%", effects: [["speed", 1.12], ["defense", 0.06]] },
  { id: "golden_scale", name: "金鳞", rarity: "rare", text: "得分收益 +30%", effects: [["score", 1.3]] },
  { id: "oracle_eye", name: "先知义眼", rarity: "rare", text: "装备掉落率 +18%，投射物伤害 +8%", effects: [["luck", 0.18], ["projectile", 1.08]] },
  { id: "plague_mask", name: "瘟疫鸟面", rarity: "rare", text: "范围伤害 +20%，最大生命 +8", effects: [["area", 1.2], ["hp", 8]] },
  { id: "red_lantern", name: "红灯笼", rarity: "rare", text: "攻击力 +12%，范围伤害 +12%", effects: [["damage", 1.12], ["area", 1.12]] },
  { id: "frozen_spur", name: "霜钉", rarity: "rare", text: "投射物伤害 +18%，攻击冷却 -5%", effects: [["projectile", 1.18], ["cooldown", 0.95]] },
  { id: "iron_prayer", name: "铁祷文", rarity: "rare", text: "防御减伤 +9%，回复 18", effects: [["defense", 0.09], ["heal", 18]] },
  { id: "crow_contract", name: "乌鸦契约", rarity: "rare", text: "装备掉落率 +25%，得分收益 -5%", effects: [["luck", 0.25], ["score", 0.95]] },
  { id: "azure_compass", name: "蓝晶罗盘", rarity: "rare", text: "移动速度 +8%，装备掉落率 +15%", effects: [["speed", 1.08], ["luck", 0.15]] },
  { id: "sunken_anchor", name: "沉船锚坠", rarity: "rare", text: "最大生命 +35，移动速度 -5%", effects: [["hp", 35], ["speed", 0.95]] },
  { id: "goblin_sprocket", name: "哥布林齿轮", rarity: "rare", text: "攻击冷却 -12%，装备掉落率 +5%", effects: [["cooldown", 0.88], ["luck", 0.05]] },
  { id: "opal_torch", name: "蛋白石火把", rarity: "rare", text: "范围伤害 +18%，得分收益 +10%", effects: [["area", 1.18], ["score", 1.1]] },
  { id: "lion_seal", name: "狮纹印", rarity: "rare", text: "攻击力 +16%，最大生命 +12", effects: [["damage", 1.16], ["hp", 12]] },
  { id: "angel_wheel", name: "天使轮", rarity: "legendary", text: "攻击冷却 -18%，防御减伤 +12%", effects: [["cooldown", 0.82], ["defense", 0.12]] },
  { id: "abyss_key", name: "深渊钥匙", rarity: "legendary", text: "装备掉落率 +45%，攻击力 +10%", effects: [["luck", 0.45], ["damage", 1.1]] },
  { id: "phoenix_ash", name: "不死鸟灰", rarity: "legendary", text: "最大生命 +35，范围伤害 +18%", effects: [["hp", 35], ["area", 1.18]] },
  { id: "thunder_relic", name: "雷鸣遗物", rarity: "legendary", text: "投射物伤害 +30%，攻击冷却 -12%", effects: [["projectile", 1.3], ["cooldown", 0.88]] },
  { id: "giant_crown", name: "巨王冠", rarity: "legendary", text: "攻击力 +35%，移动速度 -8%", effects: [["damage", 1.35], ["speed", 0.92]] },
  { id: "dream_ink", name: "梦墨瓶", rarity: "legendary", text: "范围伤害 +28%，装备掉落率 +20%", effects: [["area", 1.28], ["luck", 0.2]] },
  { id: "star_lyre", name: "星弦琴", rarity: "legendary", text: "得分收益 +40%，攻击冷却 -10%", effects: [["score", 1.4], ["cooldown", 0.9]] },
  { id: "serpent_idol", name: "蛇神像", rarity: "legendary", text: "攻击力 +18%，投射物伤害 +22%", effects: [["damage", 1.18], ["projectile", 1.22]] },
  { id: "white_tower", name: "白塔徽记", rarity: "legendary", text: "防御减伤 +16%，最大生命 +20", effects: [["defense", 0.16], ["hp", 20]] },
  { id: "black_sun", name: "黑太阳", rarity: "legendary", text: "攻击力 +28%，得分收益 +28%", effects: [["damage", 1.28], ["score", 1.28]] },
  { id: "jade_mask", name: "翡翠面具", rarity: "common", text: "防御减伤 +3%，装备掉落率 +7%", effects: [["defense", 0.03], ["luck", 0.07]] },
  { id: "paper_crane", name: "纸鹤", rarity: "common", text: "移动速度 +5%，攻击冷却 -3%", effects: [["speed", 1.05], ["cooldown", 0.97]] },
  { id: "salted_bread", name: "盐面包", rarity: "common", text: "回复 25 生命", effects: [["heal", 25]] },
  { id: "iron_nail", name: "铁钉", rarity: "common", text: "攻击力 +7%", effects: [["damage", 1.07]] },
  { id: "green_candle", name: "绿蜡烛", rarity: "common", text: "范围伤害 +7%，装备掉落率 +6%", effects: [["area", 1.07], ["luck", 0.06]] },
  { id: "lead_charm", name: "铅护符", rarity: "common", text: "最大生命 +16，移动速度 -2%", effects: [["hp", 16], ["speed", 0.98]] },
  { id: "sparking_wire", name: "火花线圈", rarity: "common", text: "投射物伤害 +8%，攻击冷却 -3%", effects: [["projectile", 1.08], ["cooldown", 0.97]] },
  { id: "ash_pouch", name: "灰袋", rarity: "common", text: "范围伤害 +9%", effects: [["area", 1.09]] },
  { id: "small_crown", name: "小王冠", rarity: "common", text: "得分收益 +18%，最大生命 +6", effects: [["score", 1.18], ["hp", 6]] },
  { id: "lucky_dice", name: "幸运骰", rarity: "common", text: "装备掉落率 +12%，攻击力 +3%", effects: [["luck", 0.12], ["damage", 1.03]] },
  { id: "vampire_fang", name: "吸血鬼獠牙", rarity: "rare", text: "造成伤害的 5% 转化为生命", effects: [["lifesteal", 0.05]] },
  { id: "blood_drinker", name: "血饮大剑", rarity: "legendary", text: "攻击力 +18%，造成伤害的 8% 转化为生命", effects: [["damage", 1.18], ["lifesteal", 0.08]] },
  { id: "scarlet_signet", name: "猩红印戒", rarity: "rare", text: "最大生命 +12，造成伤害的 4% 转化为生命", effects: [["hp", 12], ["lifesteal", 0.04]] },
  { id: "sunforged_helm", name: "日铸头盔", rarity: "set", set: "日铸", text: "日铸套装：防御 +6%。集齐 2 件额外攻击 +12%，3 件技能冷却 -12%", effects: [["defense", 0.06], ["set", "sunforged"]] },
  { id: "sunforged_plate", name: "日铸胸甲", rarity: "set", set: "日铸", text: "日铸套装：最大生命 +22。集齐 2 件额外攻击 +12%，3 件技能冷却 -12%", effects: [["hp", 22], ["set", "sunforged"]] },
  { id: "sunforged_saber", name: "日铸刃", rarity: "set", set: "日铸", text: "日铸套装：攻击 +12%。集齐 2 件额外攻击 +12%，3 件技能冷却 -12%", effects: [["damage", 1.12], ["set", "sunforged"]] },
  { id: "cursed_crown", name: "诅咒王冠", rarity: "cursed", text: "攻击 +40%，但受到伤害 +18%", effects: [["damage", 1.4], ["curseDamage", 0.18]] },
  { id: "hungry_relic", name: "饥饿遗物", rarity: "cursed", text: "吸血 +10%，但最大生命 -18", effects: [["lifesteal", 0.1], ["hp", -18]] },
  { id: "broken_hourglass", name: "碎裂沙漏", rarity: "cursed", text: "技能冷却 -22%，但移动速度 -10%", effects: [["skillCooldown", 0.78], ["speed", 0.9]] },
  { id: "knight_oath", name: "骑士誓约", rarity: "exclusive", exclusive: "knight", text: "骑士专属：大剑伤害 +28%，格挡更硬", effects: [["damage", 1.28], ["defense", 0.08]] },
  { id: "ranger_quiver", name: "游侠风暴箭袋", rarity: "exclusive", exclusive: "archer", text: "游侠专属：投射物伤害 +30%，技能冷却 -10%", effects: [["projectile", 1.3], ["skillCooldown", 0.9]] },
  { id: "mage_codex", name: "星火秘典", rarity: "exclusive", exclusive: "mage", text: "法师专属：范围伤害 +32%，技能冷却 -12%", effects: [["area", 1.32], ["skillCooldown", 0.88]] },
  { id: "rogue_veil", name: "影刃面纱", rarity: "exclusive", exclusive: "rogue", text: "盗贼专属：移速 +18%，吸血 +5%", effects: [["speed", 1.18], ["lifesteal", 0.05]] },
  { id: "dragon_core", name: "龙核遗装", rarity: "mythic", text: "神话：攻击、范围、投射物全部 +18%，Boss 额外掉落", effects: [["damage", 1.18], ["area", 1.18], ["projectile", 1.18], ["bossLoot", 1]] }
];

const PASSIVE_ITEMS = ITEM_SPECS.map(spec => ({
  ...spec,
  apply: player => applyItemEffects(player, spec.effects, spec)
}));

function applyItemEffects(player, effects, spec = {}) {
  for (const [type, value] of effects) {
    if (type === "damage") player.damage *= value;
    if (type === "speed") player.speed *= value;
    if (type === "defense") player.defense = clamp(player.defense + value, 0, 0.82);
    if (type === "cooldown") player.cooldown *= value;
    if (type === "projectile") player.projectileBonus = (player.projectileBonus || 1) * value;
    if (type === "area") player.areaBonus = (player.areaBonus || 1) * value;
    if (type === "luck") player.luck = (player.luck || 0) + value;
    if (type === "score") player.scoreBonus = (player.scoreBonus || 1) * value;
    if (type === "lifesteal") player.lifeSteal = (player.lifeSteal || 0) + value;
    if (type === "curseDamage") player.curseDamageTaken = (player.curseDamageTaken || 0) + value;
    if (type === "skillCooldown") player.skillCooldownBonus = (player.skillCooldownBonus || 1) * value;
    if (type === "set") {
      player.sets[value] = (player.sets[value] || 0) + 1;
      if (value === "sunforged" && player.sets[value] === 2) player.damage *= 1.12;
      if (value === "sunforged" && player.sets[value] === 3) player.skillCooldownBonus *= 0.88;
    }
    if (type === "hp") {
      player.maxHp = Math.max(35, player.maxHp + value);
      player.hp = Math.min(player.hp + Math.max(0, value), player.maxHp);
    }
    if (type === "heal") player.hp = Math.min(player.maxHp, player.hp + value);
    if (type === "bossLoot") player.extraBossLoot = true;
  }
}

const BOSS_TYPES = [
  { id: "bone_king", name: "骨塔守卫", color: "#f0e4c0", accent: "#7b6d54", shape: "crown", pattern: "radial", r: 35, speed: 0.82, desc: "骨矛、骨刺环、骨牢" },
  { id: "crimson_witch", name: "猩红巫王", color: "#ff4f6d", accent: "#7a1435", shape: "horns", pattern: "triple", r: 32, speed: 0.92, desc: "血弹、血矛、血仪式" },
  { id: "well_maw", name: "深井吞噬者", color: "#4ecdc4", accent: "#143f4a", shape: "maw", pattern: "mines", r: 40, speed: 0.68, desc: "水弹、深井雷、巨口脉冲" },
  { id: "clockwork_saint", name: "钟械圣徒", color: "#f3c969", accent: "#8b5f2a", shape: "gear", pattern: "cross", r: 34, speed: 0.74, desc: "齿轮弹、十字阵、旋转锯" },
  { id: "plague_hive", name: "瘟疫虫巢", color: "#9bd06a", accent: "#315026", shape: "hive", pattern: "summon", r: 38, speed: 0.62, desc: "毒种、虫群、瘟疫云" },
  { id: "storm_eye", name: "暴风独眼", color: "#8fd7ff", accent: "#25577a", shape: "eye", pattern: "spiral", r: 33, speed: 1.02, desc: "雷弹、螺旋风暴、风眼" },
  { id: "mirror_duelist", name: "镜面决斗者", color: "#d8b8ff", accent: "#5b3b7a", shape: "diamond", pattern: "fan", r: 31, speed: 1.12, desc: "镜弹、扇刃、闪光斩" },
  { id: "lava_golem", name: "熔炉巨像", color: "#ff8a3d", accent: "#632312", shape: "golem", pattern: "eruption", r: 43, speed: 0.58, desc: "熔岩弹、火山石、地火标记" },
  { id: "frost_queen", name: "霜冠女王", color: "#b6e7ff", accent: "#4b83a6", shape: "queen", pattern: "star", r: 32, speed: 0.86, desc: "冰弹、星晶、霜花爆" },
  { id: "void_dragon", name: "虚空古龙", color: "#b878ff", accent: "#2a123d", shape: "dragon", pattern: "void", r: 42, speed: 0.96, desc: "虚空球、环爆、穿刺射线" }
];

function fireEnemyShot(enemy, vx, vy, options = {}) {
  state.projectiles.push({
    owner: "enemy",
    type: options.type || "bossShot",
    pattern: options.pattern || enemy.pattern || "shot",
    x: enemy.x,
    y: enemy.y,
    vx,
    vy,
    r: options.r || 7,
    damage: enemy.damage * (options.damageScale || 0.6),
    life: options.life || 2400,
    age: 0,
    color: options.color || enemy.color
  });
}

function fireRadial(enemy, count, speed, offset = 0, options = {}) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + offset;
    fireEnemyShot(enemy, Math.cos(angle) * speed, Math.sin(angle) * speed, options);
  }
}

function spawnBossMinion(enemy) {
  const angle = Math.random() * Math.PI * 2;
  const hp = 34 + state.room * 8;
  state.enemies.push({
    x: clamp(enemy.x + Math.cos(angle) * 62, 56, W - 56),
    y: clamp(enemy.y + Math.sin(angle) * 62, 56, H - 56),
    r: 11,
    hp,
    maxHp: hp,
    speed: 1.35 + state.room * 0.03,
    damage: 7 + state.room * 1.1,
    touchTimer: 0,
    shootTimer: 1600,
    type: "grunt",
    color: enemy.accent || "#9bd06a",
    elite: false
  });
}

function bossCharge(enemy, toP, distance = 115) {
  const startX = enemy.x;
  const startY = enemy.y;
  enemy.x = clamp(enemy.x + toP.x * distance, 42, W - 42);
  enemy.y = clamp(enemy.y + toP.y * distance, 42, H - 42);
  state.effects.push({ type: "chargeTrail", x: startX, y: startY, x2: enemy.x, y2: enemy.y, r: enemy.r, life: 420, age: 0, color: enemy.color, pattern: enemy.pattern });
  const p = state.player;
  if (p && p.invuln <= 0 && dist(enemy, p) < enemy.r + p.r + 18) {
    const reduction = getDamageReduction();
    p.hp = Math.max(0, p.hp - enemy.damage * 1.25 * (1 - reduction) * (1 + (p.curseDamageTaken || 0)));
    p.invuln = 760;
    if (p.hp <= 0) gameOver();
  }
}

function bossGroundAoE(enemy, x, y, radius = 86, delay = 760) {
  state.effects.push({
    type: "groundAoE",
    x: clamp(x, radius, W - radius),
    y: clamp(y, radius, H - radius),
    r: radius,
    life: delay + 360,
    triggerAt: delay,
    triggered: false,
    damage: enemy.damage * 0.9,
    age: 0,
    color: enemy.color,
    pattern: enemy.pattern
  });
}

const RANDOM_EVENTS = [
  {
    name: "血月祭坛",
    text: "献出 18 生命，获得攻击力 +20%。生命不足时只回复 20。",
    apply: p => {
      if (p.hp > 24) {
        p.hp -= 18;
        p.damage *= 1.2;
        return "你献血点亮祭坛，攻击力提升。";
      }
      p.hp = Math.min(p.maxHp, p.hp + 20);
      return "祭坛怜悯了濒死者，你回复了生命。";
    }
  },
  {
    name: "流浪铁匠",
    text: "免费改造武器：攻击冷却 -8%，攻击力 +8%。",
    apply: p => {
      p.cooldown *= 0.92;
      p.damage *= 1.08;
      return "铁匠敲出火星，你的武器更顺手了。";
    }
  },
  {
    name: "诅咒宝箱",
    text: "获得一件装备，但下一房间敌人 +20% 生命。",
    apply: p => {
      addLootChoices(1, true);
      state.nextRoomCurse = 1.2;
      return "宝箱吐出装备，也把诅咒刻进了下一道门。";
    }
  },
  {
    name: "宁静泉水",
    text: "回复 40% 最大生命，并获得少量分数。",
    apply: p => {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4);
      state.score += Math.round(80 * (p.scoreBonus || 1));
      return "泉水驱散疲惫，你恢复了生命。";
    }
  }
];

const state = {
  running: false,
  paused: false,
  selectedHero: HEROES[0],
  keys: new Set(),
  mouse: { x: W / 2, y: H / 2, down: false },
  touch: { active: false, autoAim: false },
  player: null,
  enemies: [],
  projectiles: [],
  effects: [],
  particles: [],
  room: 1,
  xp: 0,
  level: 1,
  score: 0,
  upgradesPending: false,
  roomChoicePending: false,
  currentRoom: { type: "normal", name: "普通战斗" },
  inventory: [],
  lootedThisReward: false,
  nextRoomCurse: 1,
  roomStartedAt: 0,
  meta: loadMeta(),
  lastTime: 0,
  shake: 0
};

function makePlayer(hero) {
  return {
    x: W / 2,
    y: H / 2,
    r: 14,
    dirX: 1,
    dirY: 0,
    frame: 0,
    hero,
    maxHp: hero.hp,
    hp: hero.hp,
    speed: hero.speed,
    damage: 24,
    defense: hero.id === "guardian" ? 0.55 : 0.35,
    cooldown: hero.cooldown,
    lastAttack: 0,
    lastSkill: -99999,
    lastGuard: -99999,
    guardUntil: 0,
    guardType: HERO_SKILLS[hero.id]?.defense || "防御",
    invuln: 1600,
    projectileBonus: 1,
    areaBonus: 1,
    luck: 0,
    scoreBonus: 1,
    lifeSteal: 0,
    curseDamageTaken: 0,
    skillCooldownBonus: 1,
    sets: {},
    extraBossLoot: false,
    kills: 0
  };
}

function spawnRoom() {
  state.enemies = [];
  state.projectiles = [];
  state.effects = [];
  state.roomStartedAt = now();
  const roomType = state.currentRoom.type;
  if (roomType === "event" || roomType === "treasure") return;

  if (roomType === "boss") {
    spawnBoss();
    state.nextRoomCurse = 1;
    return;
  }

  const eliteRoom = roomType === "elite";
  const count = (eliteRoom ? 4 : 5) + Math.floor(state.room * (eliteRoom ? 1.15 : 1.6));
  for (let i = 0; i < count; i++) {
    const edge = Math.floor(Math.random() * 4);
    const enemy = {
      x: edge === 0 ? 48 : edge === 1 ? W - 48 : 80 + Math.random() * (W - 160),
      y: edge === 2 ? 48 : edge === 3 ? H - 48 : 80 + Math.random() * (H - 160),
      r: 12 + Math.random() * 4,
      hp: (38 + state.room * 12) * state.nextRoomCurse,
      maxHp: (38 + state.room * 12) * state.nextRoomCurse,
      speed: 1.15 + state.room * 0.055 + Math.random() * 0.25,
      damage: 8 + state.room * 1.8,
      touchTimer: 0,
      shootTimer: 900 + Math.random() * 1200,
      type: "grunt",
      color: Math.random() > 0.72 ? "#d971ff" : "#e55b5b",
      elite: eliteRoom || Math.random() < Math.min(0.08 + state.room * 0.015, 0.22)
    };
    if (enemy.elite) {
      enemy.r += 4;
      enemy.hp *= 1.65;
      enemy.maxHp = enemy.hp;
      enemy.damage *= 1.35;
      enemy.speed *= 0.88;
      enemy.color = "#ffb14a";
    }
    state.enemies.push(enemy);
  }
  state.nextRoomCurse = 1;
}

function spawnBoss() {
  const bossType = BOSS_TYPES[Math.floor(state.room / 5 - 1) % BOSS_TYPES.length];
  const hp = 380 + state.room * 90 + bossType.r * 4;
  state.enemies.push({
    x: W / 2,
    y: 110,
    r: bossType.r,
    hp,
    maxHp: hp,
    speed: bossType.speed + state.room * 0.025,
    damage: 16 + state.room * 2.4,
    touchTimer: 0,
    shootTimer: 900,
    burstTimer: 1800,
    specialTimer: 1300,
    type: "boss",
    id: bossType.id,
    name: bossType.name,
    color: bossType.color,
    accent: bossType.accent,
    shape: bossType.shape,
    pattern: bossType.pattern,
    elite: true,
    boss: true
  });
}

function startGame() {
  if (!state.meta.unlocked.includes(state.selectedHero.id)) return;
  state.running = true;
  state.paused = false;
  state.player = makePlayer(state.selectedHero);
  state.room = 1;
  state.xp = 0;
  state.level = 1;
  state.score = 0;
  state.upgradesPending = false;
  state.roomChoicePending = false;
  state.currentRoom = { type: "normal", name: "普通战斗" };
  state.inventory = [];
  state.lootedThisReward = false;
  state.nextRoomCurse = 1;
  state.shake = 0;
  spawnRoom();
  overlay.classList.add("hidden");
  renderUpgradeChoices([]);
  renderRoomChoices([]);
  renderItems();
}

function showOverlay(title, text, button = "继续") {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlayBtn.textContent = button;
  overlay.classList.remove("hidden");
}

function gameOver() {
  state.running = false;
  state.meta.highScore = Math.max(state.meta.highScore || 0, state.score);
  if (state.meta.highScore >= 600) unlockHero("guardian");
  if (state.meta.highScore >= 1000) unlockHero("alchemist");
  if (state.meta.highScore >= 1400) unlockHero("gunner");
  if (state.meta.highScore >= 1800) unlockHero("warlock");
  if (state.meta.highScore >= 2200) unlockHero("engineer");
  if (state.meta.highScore >= 2600) unlockHero("sister");
  saveMeta();
  showOverlay(
    "闯关失败",
    `你抵达第 ${state.room} 关，击败 ${state.player.kills} 名敌人，得分 ${state.score}。最高分 ${state.meta.highScore}。选择角色后可以再次挑战。`,
    "重新开始"
  );
}

function normalize(dx, dy) {
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function getAimVector() {
  const p = state.player;
  if (!p) return { x: 1, y: 0 };
  if (state.touch.autoAim && state.enemies.length) {
    const target = state.enemies
      .filter(enemy => enemy.hp > 0)
      .sort((a, b) => dist(p, a) - dist(p, b))[0];
    if (target) return normalize(target.x - p.x, target.y - p.y);
  }
  const aim = normalize(state.mouse.x - p.x, state.mouse.y - p.y);
  if (Math.abs(aim.x) + Math.abs(aim.y) > 0.01) return aim;
  return normalize(p.dirX || 1, p.dirY || 0);
}

function attack() {
  const p = state.player;
  if (!p || !state.running || state.upgradesPending || state.paused) return;
  const t = now();
  if (t - p.lastAttack < p.cooldown) return;
  p.lastAttack = t;

  const aim = getAimVector();
  p.dirX = aim.x;
  p.dirY = aim.y;

  const base = p.damage;
  const common = { owner: "player", age: 0 };

  if (p.hero.attack === "arc") {
    state.effects.push({ ...common, type: "greatsword", x: p.x, y: p.y, dx: aim.x, dy: aim.y, r: 96, life: 210, damage: base * 1.35 * p.areaBonus, knock: 30, hit: new Set() });
  }
  if (p.hero.attack === "arrow") {
    state.projectiles.push({ ...common, type: "arrow", x: p.x + aim.x * 20, y: p.y + aim.y * 20, vx: aim.x * 8, vy: aim.y * 8, r: 5, life: 840, damage: base * 0.95 * p.projectileBonus, pierce: 1 });
  }
  if (p.hero.attack === "orb") {
    state.projectiles.push({ ...common, type: "orb", x: p.x + aim.x * 22, y: p.y + aim.y * 22, vx: aim.x * 5.2, vy: aim.y * 5.2, r: 8, life: 920, damage: base * 0.85 * p.projectileBonus, explode: 76 * p.areaBonus });
  }
  if (p.hero.attack === "dash") {
    p.x = clamp(p.x + aim.x * 34, 32, W - 32);
    p.y = clamp(p.y + aim.y * 34, 32, H - 32);
    p.invuln = Math.max(p.invuln, 220);
    state.effects.push({ ...common, type: "stab", x: p.x, y: p.y, dx: aim.x, dy: aim.y, r: 54, life: 105, damage: base * 1.25, hit: new Set() });
  }
  if (p.hero.attack === "bash") {
    state.effects.push({ ...common, type: "bash", x: p.x, y: p.y, dx: aim.x, dy: aim.y, r: 62, life: 140, damage: base * 0.9, knock: 34, hit: new Set() });
  }
  if (p.hero.attack === "bomb") {
    state.projectiles.push({ ...common, type: "bomb", x: p.x + aim.x * 18, y: p.y + aim.y * 18, vx: aim.x * 4.4, vy: aim.y * 4.4, r: 7, life: 620, damage: base * 0.75 * p.projectileBonus, explode: 64 * p.areaBonus, fire: true });
  }
  if (p.hero.attack === "spread") {
    const angle = Math.atan2(aim.y, aim.x);
    for (const offset of [-0.24, 0, 0.24]) {
      const a = angle + offset;
      state.projectiles.push({ ...common, type: "spark", x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * 7.2, vy: Math.sin(a) * 7.2, r: 5, life: 760, damage: base * 0.72 * p.projectileBonus, pierce: 0 });
    }
  }
  if (p.hero.attack === "leech") {
    state.projectiles.push({ ...common, type: "leech", x: p.x + aim.x * 20, y: p.y + aim.y * 20, vx: aim.x * 5.8, vy: aim.y * 5.8, r: 8, life: 980, damage: base * 0.95 * p.projectileBonus, pierce: 0, leech: 7 });
  }
  if (p.hero.attack === "mine") {
    state.projectiles.push({ ...common, type: "mine", x: p.x + aim.x * 18, y: p.y + aim.y * 18, vx: aim.x * 2.2, vy: aim.y * 2.2, r: 9, life: 780, damage: base * 0.9 * p.projectileBonus, explode: 88 * p.areaBonus, fire: true });
  }
  if (p.hero.attack === "ring") {
    state.effects.push({ ...common, type: "ring", x: p.x, y: p.y, r: 86 * p.areaBonus, life: 190, damage: base * 1.05 * p.areaBonus, hit: new Set() });
  }
  burst(p.x + aim.x * 24, p.y + aim.y * 24, p.hero.color, 8);
}

function useSkill() {
  const p = state.player;
  if (!p || !state.running || state.upgradesPending || state.paused) return;
  const skill = HERO_SKILLS[p.hero.id];
  const t = now();
  const cooldown = skill.cooldown * (p.skillCooldownBonus || 1);
  if (!skill || t - p.lastSkill < cooldown) return;
  p.lastSkill = t;

  const aim = getAimVector();
  const angle = Math.atan2(aim.y, aim.x);
  const common = { owner: "player", age: 0 };
  const base = p.damage;

  if (p.hero.id === "knight") {
    for (const offset of [-0.42, 0, 0.42]) {
      state.effects.push({ ...common, type: "greatsword", x: p.x, y: p.y, dx: Math.cos(angle + offset), dy: Math.sin(angle + offset), r: 112, life: 260, damage: base * 1.45 * p.areaBonus, knock: 42, hit: new Set() });
    }
  }
  if (p.hero.id === "archer") {
    for (let i = -3; i <= 3; i++) {
      const a = angle + i * 0.14;
      state.projectiles.push({ ...common, type: "arrow", x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22, vx: Math.cos(a) * 9.2, vy: Math.sin(a) * 9.2, r: 5, life: 980, damage: base * 0.82 * p.projectileBonus, pierce: 2 });
    }
  }
  if (p.hero.id === "mage") {
    areaDamage(p.x, p.y, 132 * p.areaBonus, base * 1.55 * p.areaBonus);
    state.effects.push({ type: "frostBloom", x: p.x, y: p.y, r: 120, life: 520, age: 0, color: p.hero.color, pattern: "star" });
  }
  if (p.hero.id === "rogue") {
    p.x = clamp(p.x + aim.x * 82, 32, W - 32);
    p.y = clamp(p.y + aim.y * 82, 32, H - 32);
    p.invuln = Math.max(p.invuln, 850);
    for (const offset of [-0.3, 0.3]) {
      state.effects.push({ ...common, type: "stab", x: p.x, y: p.y, dx: Math.cos(angle + offset), dy: Math.sin(angle + offset), r: 72, life: 160, damage: base * 1.25, hit: new Set() });
    }
  }
  if (p.hero.id === "guardian") {
    p.guardUntil = Math.max(p.guardUntil, t + 2600);
    state.effects.push({ ...common, type: "ring", x: p.x, y: p.y, r: 118, life: 330, damage: base * 1.15 * p.areaBonus, hit: new Set() });
  }
  if (p.hero.id === "alchemist") {
    for (const offset of [-0.45, 0, 0.45]) {
      const a = angle + offset;
      state.projectiles.push({ ...common, type: "bomb", x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * 4.8, vy: Math.sin(a) * 4.8, r: 8, life: 680, damage: base * 0.9 * p.projectileBonus, explode: 86 * p.areaBonus, fire: true });
    }
  }
  if (p.hero.id === "gunner") {
    for (let i = -4; i <= 4; i++) {
      const a = angle + i * 0.11;
      state.projectiles.push({ ...common, type: "spark", x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22, vx: Math.cos(a) * 8.8, vy: Math.sin(a) * 8.8, r: 5, life: 820, damage: base * 0.62 * p.projectileBonus, pierce: 0 });
    }
  }
  if (p.hero.id === "warlock") {
    p.hp = Math.max(1, p.hp - 8);
    p.lifeSteal += 0.03;
    areaDamage(p.x, p.y, 112 * p.areaBonus, base * 1.35 * p.areaBonus);
    state.effects.push({ type: "bloodRitual", x: p.x, y: p.y, r: 96, life: 760, age: 0, color: p.hero.color, pattern: "triple" });
  }
  if (p.hero.id === "engineer") {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      state.projectiles.push({ ...common, type: "mine", x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 30, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, r: 9, life: 950, damage: base * 0.78 * p.projectileBonus, explode: 72 * p.areaBonus, fire: true });
    }
  }
  if (p.hero.id === "sister") {
    p.hp = Math.min(p.maxHp, p.hp + 28);
    p.guardUntil = Math.max(p.guardUntil, t + 1800);
    state.effects.push({ ...common, type: "ring", x: p.x, y: p.y, r: 132, life: 420, damage: base * 0.95 * p.areaBonus, hit: new Set() });
  }
  burst(p.x, p.y, p.hero.color, 22);
}

function useDefenseAction() {
  const p = state.player;
  if (!p || !state.running || state.upgradesPending || state.paused) return;
  const t = now();
  if (t - p.lastGuard < 900) return;
  p.lastGuard = t;
  const aim = normalize(p.dirX || state.mouse.x - p.x, p.dirY || state.mouse.y - p.y);
  const dodgeIds = new Set(["archer", "mage", "rogue", "alchemist", "gunner"]);
  if (dodgeIds.has(p.hero.id)) {
    const distance = p.hero.id === "mage" ? 78 : p.hero.id === "rogue" ? 92 : 62;
    p.x = clamp(p.x + aim.x * distance, 32, W - 32);
    p.y = clamp(p.y + aim.y * distance, 32, H - 32);
    p.invuln = Math.max(p.invuln, p.hero.id === "rogue" ? 720 : 520);
    burst(p.x, p.y, p.hero.color, 14);
  } else {
    p.guardUntil = Math.max(p.guardUntil, t + (p.hero.id === "guardian" ? 1250 : 900));
    p.invuln = Math.max(p.invuln, 180);
    burst(p.x, p.y, p.hero.color, 10);
  }
}

function hitEnemy(enemy, amount, knockX = 0, knockY = 0) {
  const dealt = Math.max(0, Math.min(enemy.hp, amount));
  enemy.hp -= amount;
  enemy.x = clamp(enemy.x + knockX, 24, W - 24);
  enemy.y = clamp(enemy.y + knockY, 24, H - 24);
  state.shake = Math.max(state.shake, 5);
  burst(enemy.x, enemy.y, enemy.color, 7);
  if (state.player?.lifeSteal > 0 && dealt > 0) {
    const heal = dealt * state.player.lifeSteal;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    if (heal >= 1) burst(state.player.x, state.player.y, "#d96a8a", 4);
  }
  if (enemy.hp <= 0) {
    state.score += Math.round((enemy.boss ? 250 : enemy.elite ? 60 : 25) * (state.player.scoreBonus || 1));
    state.xp += enemy.boss ? 45 : enemy.elite ? 18 : 10;
    state.player.kills += 1;
  }
}

function burst(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.8 + Math.random() * 2.2;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 280 + Math.random() * 220,
      age: 0,
      color
    });
  }
}

function areaDamage(x, y, radius, damage, fire = false) {
  state.effects.push({ type: fire ? "fire" : "nova", x, y, r: radius, life: fire ? 1400 : 230, age: 0, damage, tick: 0, hit: new Set() });
  burst(x, y, fire ? "#ff8a3d" : "#c993ff", 16);
}

function update(dt) {
  if (!state.running || state.paused || state.upgradesPending) return;
  const p = state.player;
  const sec = dt / 16.67;
  p.frame += dt;
  p.invuln = Math.max(0, p.invuln - dt);
  state.shake = Math.max(0, state.shake - dt * 0.04);

  let mx = 0;
  let my = 0;
  if (state.keys.has("KeyW") || state.keys.has("ArrowUp")) my -= 1;
  if (state.keys.has("KeyS") || state.keys.has("ArrowDown")) my += 1;
  if (state.keys.has("KeyA") || state.keys.has("ArrowLeft")) mx -= 1;
  if (state.keys.has("KeyD") || state.keys.has("ArrowRight")) mx += 1;
  const move = normalize(mx, my);
  if (mx || my) {
    p.x = clamp(p.x + move.x * p.speed * sec * (isDefending() ? 0.62 : 1), 28, W - 28);
    p.y = clamp(p.y + move.y * p.speed * sec * (isDefending() ? 0.62 : 1), 28, H - 28);
    p.dirX = move.x;
    p.dirY = move.y;
  }
  if (state.mouse.down) attack();

  for (const enemy of state.enemies) {
    const toP = normalize(p.x - enemy.x, p.y - enemy.y);
    const roomAwake = now() - state.roomStartedAt > 1200;
    if (roomAwake) {
      enemy.x += toP.x * enemy.speed * sec;
      enemy.y += toP.y * enemy.speed * sec;
      updateEnemyAttack(enemy, toP, dt);
    }
    enemy.touchTimer = Math.max(0, enemy.touchTimer - dt);
    if (dist(enemy, p) < enemy.r + p.r && enemy.touchTimer <= 0 && p.invuln <= 0) {
      const reduction = getDamageReduction();
      p.hp = Math.max(0, p.hp - enemy.damage * (1 - reduction) * (1 + (p.curseDamageTaken || 0)));
      p.invuln = 620;
      enemy.touchTimer = 760;
      enemy.x -= toP.x * 26;
      enemy.y -= toP.y * 26;
      state.shake = 9;
      burst(p.x, p.y, "#ffffff", 10);
      if (p.hp <= 0) gameOver();
    }
  }

  updateProjectiles(dt);
  updateEffects(dt);
  updateParticles(dt);
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);

  if (state.enemies.length === 0) completeRoom();
}

function updateEnemyAttack(enemy, toP, dt) {
  enemy.shootTimer = Math.max(0, enemy.shootTimer - dt);
  if (enemy.boss) {
    enemy.burstTimer = Math.max(0, enemy.burstTimer - dt);
    enemy.specialTimer = Math.max(0, enemy.specialTimer - dt);
    if (enemy.burstTimer <= 0) {
      enemy.burstTimer = 1700 + Math.random() * 850;
      bossBurstAttack(enemy, toP);
    }
    if (enemy.specialTimer <= 0) {
      enemy.specialTimer = 3200 + Math.random() * 1500;
      bossSpecialAttack(enemy, toP);
    }
  }
  if (enemy.shootTimer <= 0 && (enemy.boss || enemy.elite)) {
    enemy.shootTimer = enemy.boss ? 820 : 1700;
    if (enemy.boss) bossBasicAttack(enemy, toP);
    else fireEnemyShot(enemy, toP.x * 3.4, toP.y * 3.4, { type: "enemyShot", r: 5, damageScale: 0.65, life: 2200 });
  }
}

function bossBasicAttack(enemy, toP) {
  const a = Math.atan2(toP.y, toP.x);
  const pattern = enemy.pattern;
  if (pattern === "triple" || pattern === "fan") {
    [-0.18, 0, 0.18].forEach(offset => fireEnemyShot(enemy, Math.cos(a + offset) * 4.7, Math.sin(a + offset) * 4.7, { r: 7, damageScale: 0.55, life: 1900 }));
    return;
  }
  if (pattern === "cross") {
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(offset => fireEnemyShot(enemy, Math.cos(offset) * 3.6, Math.sin(offset) * 3.6, { r: 6, damageScale: 0.48, life: 1900 }));
    return;
  }
  if (pattern === "star") {
    [-0.38, 0, 0.38].forEach(offset => fireEnemyShot(enemy, Math.cos(a + offset) * 4.2, Math.sin(a + offset) * 4.2, { r: 6, damageScale: 0.52, life: 2000 }));
    return;
  }
  fireEnemyShot(enemy, toP.x * 4.5, toP.y * 4.5, { type: "bossShot", r: enemy.pattern === "eruption" ? 10 : 8, damageScale: 0.62, life: 2200 });
}

function bossBurstAttack(enemy, toP) {
  const t = now() / 700;
  const a = Math.atan2(toP.y, toP.x);
  if (enemy.pattern === "radial") fireRadial(enemy, 16, 3.25, t, { r: 6, damageScale: 0.52 });
  if (enemy.pattern === "triple") [-0.42, -0.18, 0.18, 0.42].forEach(offset => fireEnemyShot(enemy, Math.cos(a + offset) * 5.0, Math.sin(a + offset) * 5.0, { r: 7, damageScale: 0.62 }));
  if (enemy.pattern === "mines") fireRadial(enemy, 8, 2.0, t, { r: 11, damageScale: 0.48, life: 3200, type: "bossMine" });
  if (enemy.pattern === "cross") [0, Math.PI / 4, Math.PI / 2, Math.PI * 0.75, Math.PI, Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75].forEach(angle => fireEnemyShot(enemy, Math.cos(angle) * 4.0, Math.sin(angle) * 4.0, { r: 8, damageScale: 0.56 }));
  if (enemy.pattern === "summon") {
    spawnBossMinion(enemy);
    fireRadial(enemy, 10, 2.8, t, { r: 6, damageScale: 0.46 });
  }
  if (enemy.pattern === "spiral") fireRadial(enemy, 9, 3.8, t * 1.7, { r: 6, damageScale: 0.54 });
  if (enemy.pattern === "fan") [-0.68, -0.42, -0.2, 0, 0.2, 0.42, 0.68].forEach(offset => fireEnemyShot(enemy, Math.cos(a + offset) * 5.25, Math.sin(a + offset) * 5.25, { r: 5, damageScale: 0.48, life: 1600 }));
  if (enemy.pattern === "eruption") {
    fireRadial(enemy, 12, 2.45, t, { r: 10, damageScale: 0.58, type: "bossMine" });
    state.effects.push({ type: "warning", x: state.player.x, y: state.player.y, r: 80, life: 520, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "star") fireRadial(enemy, 10, 4.35, t, { r: 7, damageScale: 0.58 });
  if (enemy.pattern === "void") {
    fireRadial(enemy, 14, 3.1, t, { r: 7, damageScale: 0.52 });
    fireEnemyShot(enemy, toP.x * 6.0, toP.y * 6.0, { r: 10, damageScale: 0.72, life: 1400, type: "voidRay" });
  }
  if (Math.random() < 0.45) bossGroundAoE(enemy, state.player.x, state.player.y, enemy.pattern === "eruption" ? 108 : 78);
  if (Math.random() < 0.28 && state.enemies.filter(e => !e.boss).length < 8) spawnBossMinion(enemy);
  state.effects.push({ type: "warning", x: enemy.x, y: enemy.y, r: enemy.r * 3.2, life: 380, age: 0, color: enemy.color, pattern: enemy.pattern });
}

function bossSpecialAttack(enemy, toP) {
  const t = now() / 500;
  const p = state.player;
  if (enemy.pattern === "radial") {
    bossCharge(enemy, toP, 95);
    fireRadial(enemy, 8, 4.6, t, { r: 9, damageScale: 0.72, type: "boneShard" });
    state.effects.push({ type: "bonePrison", x: p.x, y: p.y, r: 76, life: 780, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "triple") {
    bossCharge(enemy, toP, 125);
    for (let i = -1; i <= 1; i++) {
      const a = Math.atan2(toP.y, toP.x) + i * 0.5;
      fireEnemyShot(enemy, Math.cos(a) * 6.2, Math.sin(a) * 6.2, { r: 10, damageScale: 0.76, type: "bloodLance", life: 1500 });
    }
    state.effects.push({ type: "bloodRitual", x: enemy.x, y: enemy.y, r: 110, life: 720, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "mines") {
    bossGroundAoE(enemy, p.x, p.y, 98, 880);
    for (let i = 0; i < 5; i++) {
      const a = t + i * Math.PI * 0.4;
      fireEnemyShot(enemy, Math.cos(a) * 1.4, Math.sin(a) * 1.4, { r: 13, damageScale: 0.6, life: 3800, type: "bossMine" });
    }
    state.effects.push({ type: "mawPulse", x: enemy.x, y: enemy.y, r: 120, life: 700, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "cross") {
    bossCharge(enemy, toP, 82);
    [0, Math.PI / 2].forEach(axis => {
      [-1, 1].forEach(side => fireEnemyShot(enemy, Math.cos(axis) * side * 5.8, Math.sin(axis) * side * 5.8, { r: 11, damageScale: 0.76, type: "gearBlade", life: 1800 }));
    });
    state.effects.push({ type: "gearSpin", x: enemy.x, y: enemy.y, r: 100, life: 700, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "summon") {
    spawnBossMinion(enemy);
    spawnBossMinion(enemy);
    fireRadial(enemy, 12, 2.7, t, { r: 6, damageScale: 0.45, type: "poisonSeed" });
    state.effects.push({ type: "hiveCloud", x: enemy.x, y: enemy.y, r: 130, life: 900, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "spiral") {
    bossCharge(enemy, toP, 130);
    fireRadial(enemy, 22, 2.8, t, { r: 5, damageScale: 0.4, type: "stormBolt" });
    state.effects.push({ type: "stormEye", x: enemy.x, y: enemy.y, r: 120, life: 850, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "fan") {
    bossCharge(enemy, toP, 150);
    const a = Math.atan2(toP.y, toP.x);
    for (let i = -4; i <= 4; i++) fireEnemyShot(enemy, Math.cos(a + i * 0.16) * 6.0, Math.sin(a + i * 0.16) * 6.0, { r: 6, damageScale: 0.55, type: "mirrorKnife", life: 1300 });
    state.effects.push({ type: "mirrorFlash", x: enemy.x, y: enemy.y, r: 95, life: 620, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "eruption") {
    bossGroundAoE(enemy, p.x, p.y, 112, 720);
    state.effects.push({ type: "lavaMark", x: p.x, y: p.y, r: 95, life: 760, age: 0, color: enemy.color, pattern: enemy.pattern });
    fireRadial(enemy, 10, 3.2, t, { r: 10, damageScale: 0.58, type: "lavaRock" });
  }
  if (enemy.pattern === "star") {
    bossGroundAoE(enemy, p.x, p.y, 88, 700);
    fireRadial(enemy, 5, 5.4, t, { r: 10, damageScale: 0.72, type: "iceStar" });
    fireRadial(enemy, 10, 2.6, t + Math.PI / 5, { r: 5, damageScale: 0.38, type: "iceShard" });
    state.effects.push({ type: "frostBloom", x: enemy.x, y: enemy.y, r: 116, life: 760, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
  if (enemy.pattern === "void") {
    bossCharge(enemy, toP, 105);
    fireRadial(enemy, 18, 2.6, t, { r: 6, damageScale: 0.45, type: "voidOrb" });
    fireEnemyShot(enemy, toP.x * 6.8, toP.y * 6.8, { r: 12, damageScale: 0.82, life: 1350, type: "voidRay" });
    state.effects.push({ type: "voidRift", x: enemy.x, y: enemy.y, r: 135, life: 860, age: 0, color: enemy.color, pattern: enemy.pattern });
  }
}

function isDefending() {
  const p = state.player;
  if (!p) return false;
  const blockIds = new Set(["knight", "guardian", "warlock", "engineer", "sister"]);
  return p.guardUntil > now() || (blockIds.has(p.hero.id) && (state.keys.has("ShiftLeft") || state.keys.has("ShiftRight")));
}

function getDamageReduction() {
  const p = state.player;
  if (!p) return 0;
  if (p.guardUntil > now()) return Math.min(0.9, p.defense + 0.28);
  return isDefending() ? p.defense : 0;
}

function updateProjectiles(dt) {
  for (const pr of state.projectiles) {
    pr.age += dt;
    pr.x += pr.vx * (dt / 16.67);
    pr.y += pr.vy * (dt / 16.67);
    if (pr.type === "bomb") pr.vy += 0.045 * (dt / 16.67);

    if (pr.owner === "enemy") {
      const p = state.player;
      if (p && p.invuln <= 0 && dist(pr, p) < pr.r + p.r) {
        const reduction = getDamageReduction();
        p.hp = Math.max(0, p.hp - pr.damage * (1 - reduction) * (1 + (p.curseDamageTaken || 0)));
        p.invuln = 520;
        pr.age = pr.life + 1;
        burst(p.x, p.y, "#ffffff", 10);
        if (p.hp <= 0) gameOver();
      }
      continue;
    }

    for (const enemy of state.enemies) {
      if (enemy.hp > 0 && dist(pr, enemy) < pr.r + enemy.r) {
        hitEnemy(enemy, pr.damage, pr.vx * 1.4, pr.vy * 1.4);
        if (pr.leech) state.player.hp = Math.min(state.player.maxHp, state.player.hp + pr.leech);
        if (pr.explode) {
          areaDamage(pr.x, pr.y, pr.explode, pr.damage, pr.fire);
          pr.age = pr.life + 1;
        } else {
          pr.pierce -= 1;
          if (pr.pierce < 0) pr.age = pr.life + 1;
        }
      }
    }
    if (pr.type === "mine" && pr.age > pr.life - 20) {
      areaDamage(pr.x, pr.y, pr.explode, pr.damage, pr.fire);
    }
    if (pr.x < 14 || pr.x > W - 14 || pr.y < 14 || pr.y > H - 14) {
      if (pr.explode) areaDamage(pr.x, pr.y, pr.explode, pr.damage, pr.fire);
      pr.age = pr.life + 1;
    }
  }
  state.projectiles = state.projectiles.filter(pr => pr.age <= pr.life);
}

function updateEffects(dt) {
  for (const ef of state.effects) {
    ef.age += dt;
    if (ef.type === "arc" || ef.type === "greatsword" || ef.type === "stab" || ef.type === "bash") {
      for (const enemy of state.enemies) {
        if (ef.hit.has(enemy)) continue;
        const toE = normalize(enemy.x - ef.x, enemy.y - ef.y);
        const dot = toE.x * ef.dx + toE.y * ef.dy;
        const arcWidth = ef.type === "stab" ? 0.62 : ef.type === "greatsword" ? 0.08 : 0.28;
        if (dist(ef, enemy) < ef.r + enemy.r && dot > arcWidth) {
          ef.hit.add(enemy);
          hitEnemy(enemy, ef.damage, toE.x * (ef.knock || 18), toE.y * (ef.knock || 18));
        }
      }
    }
    if (ef.type === "ring") {
      for (const enemy of state.enemies) {
        if (ef.hit.has(enemy)) continue;
        const toE = normalize(enemy.x - ef.x, enemy.y - ef.y);
        if (dist(ef, enemy) < ef.r + enemy.r) {
          ef.hit.add(enemy);
          hitEnemy(enemy, ef.damage, toE.x * 16, toE.y * 16);
        }
      }
    }
    if (ef.type === "nova" || ef.type === "fire") {
      ef.tick -= dt;
      if (ef.tick <= 0) {
        ef.tick = ef.type === "fire" ? 210 : 9999;
        for (const enemy of state.enemies) {
          if (dist(ef, enemy) < ef.r + enemy.r && (ef.type === "fire" || !ef.hit.has(enemy))) {
            ef.hit.add(enemy);
            hitEnemy(enemy, ef.type === "fire" ? ef.damage * 0.32 : ef.damage * 0.9);
          }
        }
      }
    }
    if (ef.type === "groundAoE" && !ef.triggered && ef.age >= ef.triggerAt) {
      ef.triggered = true;
      const p = state.player;
      if (p && p.invuln <= 0 && dist(ef, p) < ef.r + p.r) {
        const reduction = getDamageReduction();
        p.hp = Math.max(0, p.hp - ef.damage * (1 - reduction) * (1 + (p.curseDamageTaken || 0)));
        p.invuln = 650;
        burst(p.x, p.y, ef.color || "#ff4f6d", 16);
        if (p.hp <= 0) gameOver();
      }
      burst(ef.x, ef.y, ef.color || "#ff4f6d", 24);
    }
  }
  state.effects = state.effects.filter(ef => ef.age <= ef.life);
}

function updateParticles(dt) {
  for (const pt of state.particles) {
    pt.age += dt;
    pt.x += pt.vx * (dt / 16.67);
    pt.y += pt.vy * (dt / 16.67);
    pt.vx *= 0.98;
    pt.vy *= 0.98;
  }
  state.particles = state.particles.filter(pt => pt.age <= pt.life);
}

function completeRoom() {
  state.running = false;
  state.upgradesPending = true;
  state.roomChoicePending = false;
  state.level += 1;
  state.score += Math.round((100 + state.room * 20) * (state.player.scoreBonus || 1));
  state.lootedThisReward = false;
  const choices = getUpgradeChoices();
  renderUpgradeChoices(choices);
  addLootChoices(getLootCount(), false);
  showOverlay(
    `第 ${state.room} 关完成`,
    "选择一项升级，可选拾取装备；随后在右侧选择下一房间。第 5、10、15 关会强制进入 Boss 房。",
    "查看升级"
  );
}

function getLootCount() {
  const type = state.currentRoom.type;
  if (type === "boss") return state.player.extraBossLoot ? 3 : 2;
  if (type === "elite") return Math.random() < 0.85 + state.player.luck ? 2 : 1;
  if (Math.random() < 0.35 + state.player.luck) return 1;
  return 0;
}

function getLootChoices(count) {
  const owned = new Set(state.inventory.map(item => item.id));
  return PASSIVE_ITEMS
    .filter(item => !owned.has(item.id))
    .filter(item => !item.exclusive || item.exclusive === state.player.hero.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, count);
}

function addLootChoices(count, force = false) {
  const choices = getLootChoices(count);
  renderLootChoices(choices, force);
}

function getUpgradeChoices() {
  const options = [
    { name: "磨利武器", text: "攻击力 +18%", apply: p => p.damage *= 1.18 },
    { name: "轻盈靴", text: "移动速度 +12%", apply: p => p.speed *= 1.12 },
    { name: "活力心脏", text: "最大生命 +24，并回复 24", apply: p => { p.maxHp += 24; p.hp = Math.min(p.maxHp, p.hp + 24); } },
    { name: "快速出手", text: "攻击冷却 -12%", apply: p => p.cooldown *= 0.88 },
    { name: "硬化护甲", text: "防御减伤 +8%", apply: p => p.defense = Math.min(0.75, p.defense + 0.08) },
    { name: "吸血符文", text: "立即回复 35 生命", apply: p => p.hp = Math.min(p.maxHp, p.hp + 35) }
  ];
  return options.sort(() => Math.random() - 0.5).slice(0, 3);
}

function chooseUpgrade(upgrade) {
  upgrade.apply(state.player);
  state.room += 1;
  state.running = false;
  state.upgradesPending = false;
  state.roomChoicePending = true;
  renderUpgradeChoices([]);
  renderRoomChoices(getRoomChoices());
  showOverlay(
    "选择下一房间",
    state.room % 5 === 0 ? "前方被 Boss 气息封锁，只能进入 Boss 房。" : "选择下一道门。高风险房间会带来更高装备收益。",
    "选择房间"
  );
}

function getRoomChoices() {
  if (state.room % 5 === 0) return [{ type: "boss", ...ROOM_TYPES.boss }];
  const pool = [
    { type: "normal", ...ROOM_TYPES.normal },
    { type: "elite", ...ROOM_TYPES.elite },
    { type: "event", ...ROOM_TYPES.event },
    { type: "treasure", ...ROOM_TYPES.treasure }
  ];
  return pool.sort(() => Math.random() - 0.5).slice(0, 3);
}

function chooseRoom(room) {
  state.currentRoom = room;
  state.roomChoicePending = false;
  renderRoomChoices([]);
  overlay.classList.add("hidden");
  if (room.type === "event") {
    triggerRandomEvent();
    return;
  }
  if (room.type === "treasure") {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 20);
    addLootChoices(2, true);
    state.running = false;
    state.upgradesPending = false;
    state.roomChoicePending = true;
    state.room += 1;
    renderRoomChoices(getRoomChoices());
    showOverlay("宝藏房", "你打开宝箱，获得装备选择并回复少量生命。选择下一房间继续。", "继续");
    return;
  }
  state.running = true;
  state.player.invuln = Math.max(state.player.invuln, 1000);
  spawnRoom();
}

function triggerRandomEvent() {
  const event = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
  const result = event.apply(state.player);
  state.score += Math.round(40 * (state.player.scoreBonus || 1));
  state.room += 1;
  state.roomChoicePending = true;
  renderRoomChoices(getRoomChoices());
  showOverlay(event.name, `${event.text}\n${result} 选择下一房间继续。`, "继续");
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawRoom();
  drawEffects();
  drawProjectiles();
  drawEnemies();
  if (state.player) drawPlayer();
  drawParticles();
  drawHud();
  ctx.restore();
}

function drawRoom() {
  ctx.fillStyle = "#171323";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#2c2440";
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 32) {
    for (let y = 0; y < H; y += 32) {
      ctx.strokeRect(x, y, 32, 32);
    }
  }
  ctx.fillStyle = "#2a2037";
  ctx.fillRect(24, 24, W - 48, 16);
  ctx.fillRect(24, H - 40, W - 48, 16);
  ctx.fillRect(24, 24, 16, H - 48);
  ctx.fillRect(W - 40, 24, 16, H - 48);
  for (let i = 0; i < 10; i++) {
    const x = 96 + ((i * 97 + state.room * 31) % (W - 192));
    const y = 96 + ((i * 53 + state.room * 47) % (H - 192));
    ctx.fillStyle = i % 2 ? "#251c31" : "#1d1829";
    ctx.fillRect(x, y, 26, 18);
    ctx.fillStyle = "#3d2c39";
    ctx.fillRect(x + 4, y - 6, 18, 6);
  }
}

function drawPlayer() {
  const p = state.player;
  const bob = Math.sin(p.frame / 110) * 2;
  const x = p.x;
  const y = p.y + bob;
  const facing = Math.sign(p.dirX || 1);

  const glow = ctx.createRadialGradient(x, y, 4, x, y, 30);
  glow.addColorStop(0, `${p.hero.color}77`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + 21, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isDefending()) {
    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (heroSpritesReady && HERO_SPRITE_INDEX[p.hero.id] !== undefined) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    const sx = HERO_SPRITE_INDEX[p.hero.id] * 64;
    ctx.drawImage(heroSprites, sx, 0, 64, 64, -34, -42, 68, 68);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  drawHeroBackLayer(p.hero.attack, p.hero.color);

  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 18);
  bodyGrad.addColorStop(0, "#ffffff");
  bodyGrad.addColorStop(0.08, p.hero.color);
  bodyGrad.addColorStop(1, "#1a1024");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.bezierCurveTo(15, -18, 18, -4, 12, 18);
  ctx.bezierCurveTo(5, 25, -5, 25, -12, 18);
  ctx.bezierCurveTo(-18, -4, -15, -18, 0, -22);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawHeroArmorLayer(p.hero.attack, p.hero.color);

  ctx.fillStyle = "#ffe7b8";
  ctx.beginPath();
  ctx.ellipse(0, -24, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#15101d";
  ctx.beginPath();
  ctx.arc(4, -25, 1.8, 0, Math.PI * 2);
  ctx.fill();

  drawHeroIdentity(p.hero);

  ctx.strokeStyle = "#0f0b16";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, 18);
  ctx.lineTo(-10, 29);
  ctx.moveTo(8, 18);
  ctx.lineTo(10, 29);
  ctx.stroke();

  drawHeroCostume(p.hero.attack, p.hero.color);
  drawHeroFrontDetails(p.hero.attack, p.hero.color);
  ctx.restore();
}

function drawHeroIdentity(hero) {
  const color = hero.color;
  ctx.save();
  ctx.lineWidth = 2;

  if (hero.id === "knight") {
    const helm = ctx.createLinearGradient(0, -38, 0, -17);
    helm.addColorStop(0, "#dbeafe");
    helm.addColorStop(1, "#335e8f");
    ctx.fillStyle = helm;
    ctx.beginPath();
    ctx.moveTo(-11, -25);
    ctx.quadraticCurveTo(-7, -39, 0, -42);
    ctx.quadraticCurveTo(9, -37, 11, -25);
    ctx.lineTo(8, -18);
    ctx.lineTo(-8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#eef7ff";
    ctx.stroke();
    ctx.fillStyle = "#f3c969";
    ctx.fillRect(-2, -45, 4, 12);
    ctx.fillRect(-8, -39, 16, 4);
    ctx.strokeStyle = "#dbeafe";
    ctx.beginPath();
    ctx.moveTo(-20, 7);
    ctx.lineTo(-32, 17);
    ctx.lineTo(-24, 24);
    ctx.stroke();
  }

  if (hero.id === "archer") {
    ctx.fillStyle = "#25452b";
    ctx.beginPath();
    ctx.moveTo(-12, -27);
    ctx.quadraticCurveTo(0, -46, 13, -27);
    ctx.lineTo(8, -18);
    ctx.quadraticCurveTo(0, -23, -8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#6fd68a";
    ctx.stroke();
    ctx.fillStyle = "#5b3b2a";
    ctx.fillRect(-22, -10, 7, 30);
    ctx.strokeStyle = "#e9d494";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-20 + i, -18);
      ctx.lineTo(-17 + i, 11);
      ctx.stroke();
    }
    ctx.fillStyle = "#6fd68a";
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(5, -43);
    ctx.lineTo(8, -33);
    ctx.closePath();
    ctx.fill();
  }

  if (hero.id === "mage") {
    const hat = ctx.createLinearGradient(0, -58, 0, -22);
    hat.addColorStop(0, "#f4d7ff");
    hat.addColorStop(0.35, "#b878ff");
    hat.addColorStop(1, "#35184f");
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.moveTo(-15, -25);
    ctx.quadraticCurveTo(-6, -52, 8, -59);
    ctx.quadraticCurveTo(5, -42, 18, -27);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f4d7ff";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(1, -40, 2.4, 0, Math.PI * 2);
    ctx.arc(8, -32, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b878ff";
    ctx.beginPath();
    ctx.arc(-18, 0, 8, 0, Math.PI * 2);
    ctx.arc(18, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (hero.id === "rogue") {
    ctx.fillStyle = "#1a1024";
    ctx.beginPath();
    ctx.moveTo(-12, -28);
    ctx.quadraticCurveTo(0, -39, 12, -28);
    ctx.lineTo(9, -18);
    ctx.lineTo(-9, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f08ac1";
    ctx.fillRect(-9, -26, 18, 4);
    ctx.fillStyle = "rgba(240,138,193,0.42)";
    ctx.beginPath();
    ctx.moveTo(-13, -10);
    ctx.lineTo(-35, -18);
    ctx.lineTo(-25, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#dbeafe";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(38, -8);
    ctx.lineTo(25, 7);
    ctx.closePath();
    ctx.fill();
  }

  if (hero.id === "guardian") {
    ctx.fillStyle = "#4d3a21";
    ctx.beginPath();
    ctx.roundRect?.(-15, -35, 30, 22, 8);
    if (!ctx.roundRect) ctx.rect(-15, -35, 30, 22);
    ctx.fill();
    ctx.strokeStyle = "#f3c969";
    ctx.stroke();
    ctx.fillStyle = "#f3c969";
    ctx.fillRect(-4, -40, 8, 8);
    ctx.fillRect(-18, -6, 36, 10);
    ctx.fillStyle = "rgba(255,240,168,0.35)";
    ctx.beginPath();
    ctx.ellipse(25, 4, 13, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hero.id === "alchemist") {
    ctx.fillStyle = "#402416";
    ctx.fillRect(-11, -35, 22, 8);
    ctx.fillStyle = "#dbeafe";
    ctx.beginPath();
    ctx.arc(-6, -27, 5, 0, Math.PI * 2);
    ctx.arc(6, -27, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff9a5f";
    ctx.stroke();
    ctx.fillStyle = "#6fd68a";
    ctx.fillRect(-24, -7, 6, 18);
    ctx.fillStyle = "#b878ff";
    ctx.fillRect(-18, -3, 5, 14);
    ctx.strokeStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(15, 9);
    ctx.quadraticCurveTo(26, 2, 19, -8);
    ctx.stroke();
  }

  if (hero.id === "gunner") {
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.ellipse(0, -30, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8fd7ff";
    ctx.fillRect(-10, -32, 20, 5);
    ctx.fillStyle = "#1f6f95";
    ctx.fillRect(13, -6, 28, 5);
    ctx.fillRect(13, 2, 28, 5);
    ctx.fillRect(13, 10, 28, 5);
    ctx.fillStyle = "#dbeafe";
    ctx.fillRect(38, -7, 6, 23);
    ctx.strokeStyle = "#8fd7ff";
    ctx.beginPath();
    ctx.arc(-18, -5, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (hero.id === "warlock") {
    ctx.fillStyle = "#2a0816";
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.moveTo(side * 7, -31);
      ctx.quadraticCurveTo(side * 19, -49, side * 13, -22);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = "#d96a8a";
    ctx.beginPath();
    ctx.arc(0, -10, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d96a8a";
    ctx.beginPath();
    ctx.arc(0, -10, 13, 0.2, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = "rgba(217,106,138,0.25)";
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.lineTo(-31, 16);
    ctx.lineTo(-8, 12);
    ctx.closePath();
    ctx.fill();
  }

  if (hero.id === "engineer") {
    ctx.fillStyle = "#f3c969";
    ctx.beginPath();
    ctx.moveTo(-13, -29);
    ctx.quadraticCurveTo(0, -43, 13, -29);
    ctx.lineTo(12, -22);
    ctx.lineTo(-12, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#333";
    ctx.fillRect(-15, -25, 30, 4);
    ctx.strokeStyle = "#9bd06a";
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(-21 + Math.cos(a) * 5, 3 + Math.sin(a) * 5);
      ctx.lineTo(-21 + Math.cos(a) * 9, 3 + Math.sin(a) * 9);
      ctx.stroke();
    }
    ctx.fillStyle = "#9bd06a";
    ctx.fillRect(16, 4, 14, 12);
    ctx.fillStyle = "#dfff8a";
    ctx.fillRect(20, 8, 6, 4);
  }

  if (hero.id === "sister") {
    ctx.fillStyle = "#f8f2dc";
    ctx.beginPath();
    ctx.moveTo(-13, -30);
    ctx.quadraticCurveTo(0, -44, 13, -30);
    ctx.quadraticCurveTo(16, -17, 0, -13);
    ctx.quadraticCurveTo(-16, -17, -13, -30);
    ctx.fill();
    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -47, 15, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff0a8";
    ctx.fillRect(-3, -12, 6, 18);
    ctx.fillRect(-9, -6, 18, 5);
    ctx.strokeStyle = "#fff0a8";
    ctx.beginPath();
    ctx.arc(20, 3, 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHeroBackLayer(attack, color) {
  const capeGrad = ctx.createLinearGradient(-18, -18, 16, 28);
  capeGrad.addColorStop(0, `${color}aa`);
  capeGrad.addColorStop(0.55, "rgba(32,18,50,0.88)");
  capeGrad.addColorStop(1, "rgba(7,5,12,0.95)");
  ctx.fillStyle = capeGrad;
  ctx.beginPath();
  ctx.moveTo(-11, -16);
  ctx.bezierCurveTo(-31, -2, -29, 24, -10, 34);
  ctx.bezierCurveTo(-18, 18, -12, 0, 0, -12);
  ctx.bezierCurveTo(13, 0, 19, 18, 11, 34);
  ctx.bezierCurveTo(29, 22, 31, -2, 11, -16);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `${color}99`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-19, 2);
  ctx.quadraticCurveTo(-8, 10, -14, 29);
  ctx.moveTo(19, 2);
  ctx.quadraticCurveTo(8, 10, 14, 29);
  ctx.stroke();

  if (attack === "dash" || attack === "leech") {
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(-24, -5);
    ctx.lineTo(-40, 4);
    ctx.lineTo(-24, 11);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHeroArmorLayer(attack, color) {
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.lineTo(-24, -3);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-6, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -10);
  ctx.lineTo(24, -3);
  ctx.lineTo(16, 4);
  ctx.lineTo(6, -4);
  ctx.closePath();
  ctx.fill();

  const chest = ctx.createLinearGradient(0, -10, 0, 18);
  chest.addColorStop(0, "rgba(255,255,255,0.34)");
  chest.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = chest;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(11, -4);
  ctx.lineTo(8, 14);
  ctx.lineTo(0, 19);
  ctx.lineTo(-8, 14);
  ctx.lineTo(-11, -4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `${color}dd`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, 17);
  ctx.moveTo(-8, 2);
  ctx.lineTo(8, 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  if (attack === "arrow") {
    ctx.moveTo(0, -2);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 12);
    ctx.lineTo(-5, 5);
  } else if (attack === "ring") {
    ctx.arc(0, 5, 6, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, -1);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 14);
    ctx.lineTo(-6, 7);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHeroFrontDetails(attack, color) {
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-7, -19);
  ctx.quadraticCurveTo(0, -15, 7, -19);
  ctx.stroke();

  ctx.fillStyle = `${color}66`;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-13 + i * 13, 22 + Math.sin(now() / 180 + i) * 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (attack === "spread" || attack === "mine") {
    ctx.strokeStyle = "#8fd7ff";
    ctx.beginPath();
    ctx.arc(-18, -7, 5, 0, Math.PI * 2);
    ctx.arc(18, -7, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHeroCostume(attack, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  if (attack === "arc") {
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.quadraticCurveTo(28, -18, 32, -2);
    ctx.stroke();
    ctx.fillStyle = "#dbeafe";
    ctx.beginPath();
    ctx.moveTo(30, -3);
    ctx.lineTo(39, -8);
    ctx.lineTo(34, 3);
    ctx.closePath();
    ctx.fill();
  }
  if (attack === "arrow") {
    ctx.beginPath();
    ctx.ellipse(12, -2, 7, 18, 0.15, -1.2, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(15, -5);
    ctx.lineTo(34, -5);
    ctx.stroke();
  }
  if (attack === "orb") {
    ctx.beginPath();
    ctx.arc(18, -8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(18, -8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (attack === "dash") {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(-15, -4);
    ctx.lineTo(-30, -12);
    ctx.lineTo(-23, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.lineTo(34, -10);
    ctx.lineTo(24, 4);
    ctx.closePath();
    ctx.fill();
  }
  if (attack === "bash") {
    ctx.beginPath();
    ctx.ellipse(20, 1, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff0a8";
    ctx.beginPath();
    ctx.arc(20, 1, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (attack === "bomb") {
    ctx.fillStyle = "#ff9a5f";
    ctx.beginPath();
    ctx.arc(20, -2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(25, -8);
    ctx.quadraticCurveTo(31, -16, 36, -10);
    ctx.stroke();
  }
  if (attack === "spread") {
    ctx.strokeStyle = "#8fd7ff";
    for (const y of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(34, y - 2);
      ctx.stroke();
    }
  }
  if (attack === "leech") {
    ctx.fillStyle = "#d96a8a";
    ctx.beginPath();
    ctx.arc(19, -4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a0816";
    ctx.beginPath();
    ctx.arc(17, -5, 2, 0, Math.PI * 2);
    ctx.arc(22, -5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (attack === "mine") {
    ctx.fillStyle = "#9bd06a";
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(28, -2);
    ctx.lineTo(24, 12);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#dfff8a";
    ctx.beginPath();
    ctx.arc(19, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (attack === "ring") {
    ctx.strokeStyle = "#fff0a8";
    ctx.beginPath();
    ctx.arc(0, 0, 18, -0.3, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0.5, Math.PI * 1.8);
    ctx.stroke();
  }
}

function drawEnemies() {
  for (const enemy of state.enemies) {
    const pulse = enemy.elite ? Math.sin(now() / 120) * 2 : 0;
    if (enemy.boss) {
      drawBossAppearance(enemy, pulse);
      drawBar(W / 2 - 180, 88, 360, 14, enemy.hp / enemy.maxHp, "#ff4f6d");
      ctx.fillStyle = "#f7e7b6";
      ctx.font = "16px Courier New";
      ctx.fillText(`${enemy.name}：${BOSS_TYPES.find(b => b.id === enemy.id)?.desc || "特殊攻击"}`, W / 2 - 120, 82);
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y + enemy.r, enemy.r, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = enemy.color;
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y + pulse, enemy.r, enemy.r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#190f1d";
      ctx.beginPath();
      ctx.arc(enemy.x - 5, enemy.y - 3 + pulse, 2.4, 0, Math.PI * 2);
      ctx.arc(enemy.x + 5, enemy.y - 3 + pulse, 2.4, 0, Math.PI * 2);
      ctx.fill();
      drawBar(enemy.x - 16, enemy.y - enemy.r - 10, 32, 5, enemy.hp / enemy.maxHp, "#e55b5b");
    }
  }
}

function drawBossAppearance(enemy, pulse) {
  const x = enemy.x;
  const y = enemy.y + pulse;
  const r = enemy.r;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  glow.addColorStop(0, `${enemy.color}aa`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.95, r * 1.25, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);

  drawBossAuraRings(enemy, r);
  drawBossSilhouette(enemy, r);
  drawBossFloatingParts(enemy, r);

  const coreGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r);
  coreGrad.addColorStop(0, "#ffffff");
  coreGrad.addColorStop(0.22, enemy.color);
  coreGrad.addColorStop(1, enemy.accent || "#160821");
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  if (enemy.shape === "dragon") {
    ctx.ellipse(0, 0, r * 0.95, r * 0.72, 0, 0, Math.PI * 2);
  } else if (enemy.shape === "golem") {
    ctx.ellipse(0, 2, r * 0.9, r * 1.05, 0, 0, Math.PI * 2);
  } else if (enemy.shape === "maw") {
    ctx.ellipse(0, 4, r * 1.05, r * 0.82, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 0, r * 0.86, r * 0.95, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawBossArmorPlates(enemy, r);
  drawBossDetails(enemy, r);
  ctx.restore();
}

function drawBossAuraRings(enemy, r) {
  ctx.save();
  ctx.rotate(now() / 1400);
  ctx.strokeStyle = `${enemy.color}88`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.28, r * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(-now() / 820);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.52, r * 0.92, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawBossFloatingParts(enemy, r) {
  ctx.fillStyle = enemy.accent || "#2a123d";
  ctx.strokeStyle = `${enemy.color}aa`;
  ctx.lineWidth = 2;
  const time = now() / 500;
  for (let i = 0; i < 6; i++) {
    const a = time * 0.35 + (Math.PI * 2 * i) / 6;
    const px = Math.cos(a) * r * 1.35;
    const py = Math.sin(a) * r * 0.85;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + Math.PI / 4);
    if (enemy.shape === "gear" || enemy.shape === "golem") {
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-8, -8, 16, 16);
    } else if (enemy.shape === "diamond" || enemy.shape === "void") {
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBossArmorPlates(enemy, r) {
  const plateGrad = ctx.createLinearGradient(-r, -r, r, r);
  plateGrad.addColorStop(0, "rgba(255,255,255,0.34)");
  plateGrad.addColorStop(0.45, `${enemy.color}66`);
  plateGrad.addColorStop(1, "rgba(0,0,0,0.36)");
  ctx.fillStyle = plateGrad;

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * r * 0.18, -r * 0.58);
    ctx.lineTo(side * r * 0.72, -r * 0.32);
    ctx.lineTo(side * r * 0.62, r * 0.16);
    ctx.lineTo(side * r * 0.18, r * 0.36);
    ctx.lineTo(side * r * 0.06, -r * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = `${enemy.color}dd`;
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.18, -r * 0.62);
    ctx.quadraticCurveTo(i * r * 0.1, 0, i * r * 0.16, r * 0.58);
    ctx.stroke();
  }

  ctx.fillStyle = "#fff4b8";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16 + Math.sin(now() / 160) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = enemy.accent || "#2a123d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBossSilhouette(enemy, r) {
  ctx.fillStyle = enemy.accent || "#2a123d";
  ctx.strokeStyle = enemy.accent || "#2a123d";
  ctx.lineWidth = 8;
  if (enemy.shape === "crown") {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.28, -r * 0.9);
      ctx.lineTo(i * r * 0.18, -r * 1.45 - (i === 0 ? 12 : 0));
      ctx.lineTo(i * r * 0.08 + 8, -r * 0.92);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (enemy.shape === "horns") {
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.55, -r * 0.55);
      ctx.bezierCurveTo(side * r * 1.35, -r * 1.2, side * r * 1.1, -r * 0.2, side * r * 0.72, -r * 0.1);
      ctx.bezierCurveTo(side * r * 1.0, -r * 0.58, side * r * 0.75, -r * 0.62, side * r * 0.55, -r * 0.55);
      ctx.fill();
    });
  }
  if (enemy.shape === "maw") {
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.45, -r * 0.25);
      ctx.bezierCurveTo(side * r * 1.2, -r * 0.55, side * r * 1.28, r * 0.55, side * r * 0.4, r * 0.42);
      ctx.lineTo(side * r * 0.72, r * 0.12);
      ctx.lineTo(side * r * 0.52, -r * 0.06);
      ctx.closePath();
      ctx.fill();
    });
  }
  if (enemy.shape === "gear") {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + now() / 1100;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (enemy.shape === "hive") {
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.45, r * 0.24, r * 0.18, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (enemy.shape === "golem") {
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.ellipse(side * r * 1.05, r * 0.1, r * 0.28, r * 0.58, side * 0.18, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (enemy.shape === "eye") {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.22, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.55, -r * 0.12);
      ctx.quadraticCurveTo(side * r * 1.3, -r * 0.6, side * r * 1.55, -r * 0.1);
      ctx.quadraticCurveTo(side * r * 1.25, r * 0.25, side * r * 0.62, r * 0.12);
      ctx.fill();
    });
  }
  if (enemy.shape === "diamond") {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(r * 1.1, 0);
    ctx.lineTo(0, r * 1.35);
    ctx.lineTo(-r * 1.1, 0);
    ctx.closePath();
    ctx.stroke();
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.42, -r * 0.48);
      ctx.lineTo(i * r * 1.05, -r * 0.16);
      ctx.lineTo(i * r * 0.56, r * 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (enemy.shape === "queen") {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.22, -r * 0.82);
      ctx.lineTo(i * r * 0.18, -r * 1.34 - Math.abs(i) * 4);
      ctx.lineTo(i * r * 0.08 + 7, -r * 0.88);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (enemy.shape === "dragon") {
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.45, -r * 0.1);
      ctx.bezierCurveTo(side * r * 1.7, -r * 1.1, side * r * 1.9, r * 0.35, side * r * 0.65, r * 0.35);
      ctx.bezierCurveTo(side * r * 1.05, -r * 0.1, side * r * 0.72, -r * 0.02, side * r * 0.45, -r * 0.1);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(0, r * 0.5);
    ctx.quadraticCurveTo(r * 0.3, r * 1.25, -r * 0.12, r * 1.55);
    ctx.stroke();
  }
}

function drawBossDetails(enemy, r) {
  ctx.fillStyle = "#fff4b8";
  if (enemy.shape === "eye") {
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.08, r * 0.45, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.accent;
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.shape === "maw") {
    ctx.fillStyle = "#050408";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 0.62, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8fff8";
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.16, 0);
      ctx.lineTo(i * r * 0.13, r * 0.22);
      ctx.stroke();
    }
  } else if (enemy.shape === "diamond") {
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.62);
    ctx.lineTo(r * 0.55, 0);
    ctx.lineTo(0, r * 0.62);
    ctx.lineTo(-r * 0.55, 0);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.15, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.25, -r * 0.15, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(255,255,255,0.32)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0.2, Math.PI * 1.25);
  ctx.stroke();

  ctx.strokeStyle = enemy.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.08 + Math.sin(now() / 180) * 3, 0, Math.PI * 2);
  ctx.stroke();
}

function drawProjectiles() {
  for (const pr of state.projectiles) {
    drawProjectileSprite(pr);
  }
}

function drawProjectileSprite(pr) {
  const angle = Math.atan2(pr.vy, pr.vx);
  const color = pr.owner === "enemy" ? pr.color || "#ff4f6d" : pr.type === "arrow" ? "#e9d494" : pr.type === "bomb" || pr.type === "mine" ? "#ff9a5f" : pr.type === "leech" ? "#d96a8a" : pr.type === "spark" ? "#8fd7ff" : "#b878ff";
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.rotate(angle);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.fillRect(-pr.r, pr.r * 0.7, pr.r * 2, 3);
  ctx.fillStyle = color;

  if (pr.type === "arrow") {
    ctx.fillRect(-pr.r * 1.8, -2, pr.r * 2.6, 4);
    ctx.beginPath();
    ctx.moveTo(pr.r * 1.2, 0);
    ctx.lineTo(pr.r * 0.2, -pr.r * 0.8);
    ctx.lineTo(pr.r * 0.2, pr.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff3bd";
    ctx.fillRect(-pr.r * 1.5, -1, pr.r * 1.2, 2);
  } else if (pr.type === "bomb") {
    ctx.fillRect(-pr.r, -pr.r, pr.r * 2, pr.r * 2);
    ctx.fillStyle = "#3a1d16";
    ctx.fillRect(-2, -pr.r - 5, 4, 6);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(2, -pr.r - 7, 4, 4);
  } else if (pr.type === "mine") {
    ctx.fillRect(-pr.r, -pr.r, pr.r * 2, pr.r * 2);
    ctx.fillStyle = "#243020";
    ctx.fillRect(-pr.r + 3, -3, pr.r * 2 - 6, 6);
    ctx.fillRect(-3, -pr.r + 3, 6, pr.r * 2 - 6);
    ctx.fillStyle = "#dfff8a";
    ctx.fillRect(-2, -2, 4, 4);
  } else if (pr.type === "orb") {
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4d7ff";
    ctx.fillRect(-pr.r * 0.45, -pr.r * 0.45, pr.r * 0.9, pr.r * 0.9);
  } else if (pr.type === "leech") {
    ctx.beginPath();
    ctx.arc(0, 0, pr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a0816";
    ctx.fillRect(-4, -2, 3, 3);
    ctx.fillRect(2, -2, 3, 3);
    ctx.fillRect(-3, 4, 6, 2);
  } else if (pr.type === "spark") {
    ctx.fillRect(-pr.r * 1.4, -pr.r * 0.55, pr.r * 2.8, pr.r * 1.1);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(pr.r * 0.4, -2, pr.r * 0.7, 4);
  } else if (pr.owner === "enemy") {
    drawBossProjectileTexture(pr);
  } else {
    ctx.fillRect(-pr.r, -pr.r, pr.r * 2, pr.r * 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(-2, -2, 4, 4);
  }
  ctx.restore();
}

function drawBossProjectileTexture(pr) {
  const r = pr.r;
  ctx.fillStyle = pr.color || "#ff4f6d";
  if (pr.type === "boneShard" || pr.pattern === "radial") {
    ctx.fillRect(-r * 1.5, -2, r * 2.5, 4);
    ctx.fillRect(r * 0.5, -r * 0.7, r * 0.7, r * 1.4);
    return;
  }
  if (pr.type === "bloodLance" || pr.pattern === "triple") {
    ctx.beginPath();
    ctx.moveTo(r * 1.7, 0);
    ctx.lineTo(-r, -r * 0.8);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r, r * 0.8);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (pr.type === "bossMine" || pr.pattern === "mines") {
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#061719";
    ctx.fillRect(-r * 0.5, -r * 0.5, r, r);
    ctx.fillStyle = "#9ff7e7";
    ctx.fillRect(-2, -2, 4, 4);
    return;
  }
  if (pr.type === "gearBlade" || pr.pattern === "cross") {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.fillRect(Math.cos(a) * r * 0.8 - 2, Math.sin(a) * r * 0.8 - 2, 4, 4);
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (pr.type === "poisonSeed" || pr.pattern === "summon") {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0ff93";
    ctx.fillRect(-r * 0.35, -r * 0.35, r * 0.7, r * 0.7);
    return;
  }
  if (pr.type === "stormBolt" || pr.pattern === "spiral") {
    ctx.fillRect(-r * 1.2, -2, r, 4);
    ctx.fillRect(-2, -r, 4, r * 2);
    ctx.fillRect(2, -2, r * 1.2, 4);
    return;
  }
  if (pr.type === "mirrorKnife" || pr.pattern === "fan") {
    ctx.beginPath();
    ctx.moveTo(r * 1.6, 0);
    ctx.lineTo(-r * 0.6, -r);
    ctx.lineTo(-r * 0.2, 0);
    ctx.lineTo(-r * 0.6, r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(-2, -r * 0.7, 3, r * 1.4);
    return;
  }
  if (pr.type === "lavaRock" || pr.pattern === "eruption") {
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(-r * 0.35, -r * 0.35, r * 0.7, r * 0.7);
    return;
  }
  if (pr.type === "iceStar" || pr.type === "iceShard" || pr.pattern === "star") {
    ctx.fillRect(-2, -r * 1.4, 4, r * 2.8);
    ctx.fillRect(-r * 1.4, -2, r * 2.8, 4);
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2, -r, 4, r * 2);
    ctx.fillRect(-r, -2, r * 2, 4);
    ctx.restore();
    return;
  }
  if (pr.type === "voidRay" || pr.type === "voidOrb" || pr.pattern === "void") {
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#06020d";
    ctx.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
    return;
  }
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(-2, -2, 4, 4);
}

function drawEffects() {
  for (const ef of state.effects) {
    const t = 1 - ef.age / ef.life;
    if (ef.type === "arc" || ef.type === "greatsword" || ef.type === "stab" || ef.type === "bash") {
      const angle = Math.atan2(ef.dy, ef.dx);
      ctx.save();
      ctx.translate(ef.x, ef.y);
      ctx.rotate(angle);
      if (ef.type === "arc") {
        ctx.fillStyle = `rgba(255,244,186,${0.38 * t})`;
        ctx.beginPath();
        ctx.moveTo(8, -ef.r * 0.45);
        ctx.lineTo(ef.r, -ef.r * 0.2);
        ctx.lineTo(ef.r * 0.72, 0);
        ctx.lineTo(ef.r, ef.r * 0.2);
        ctx.lineTo(8, ef.r * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${0.55 * t})`;
        ctx.fillRect(ef.r * 0.25, -4, ef.r * 0.48, 8);
      }
      if (ef.type === "greatsword") {
        ctx.fillStyle = `rgba(111,183,255,${0.22 * t})`;
        ctx.beginPath();
        ctx.moveTo(4, -ef.r * 0.58);
        ctx.bezierCurveTo(ef.r * 0.6, -ef.r * 0.62, ef.r * 1.05, -ef.r * 0.2, ef.r * 1.02, 0);
        ctx.bezierCurveTo(ef.r * 1.05, ef.r * 0.2, ef.r * 0.6, ef.r * 0.62, 4, ef.r * 0.58);
        ctx.lineTo(18, ef.r * 0.18);
        ctx.lineTo(ef.r * 0.82, 0);
        ctx.lineTo(18, -ef.r * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgba(230,244,255,${0.82 * t})`;
        ctx.beginPath();
        ctx.moveTo(18, -8);
        ctx.lineTo(ef.r * 0.96, -2);
        ctx.lineTo(ef.r * 0.96, 2);
        ctx.lineTo(18, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.9 * t})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(12, -ef.r * 0.34);
        ctx.quadraticCurveTo(ef.r * 0.58, -ef.r * 0.18, ef.r * 0.92, 0);
        ctx.quadraticCurveTo(ef.r * 0.58, ef.r * 0.18, 12, ef.r * 0.34);
        ctx.stroke();
      }
      if (ef.type === "stab") {
        ctx.fillStyle = `rgba(240,138,193,${0.48 * t})`;
        ctx.beginPath();
        ctx.moveTo(ef.r, 0);
        ctx.lineTo(8, -10);
        ctx.lineTo(18, 0);
        ctx.lineTo(8, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${0.7 * t})`;
        ctx.fillRect(20, -2, ef.r * 0.45, 4);
      }
      if (ef.type === "bash") {
        ctx.fillStyle = `rgba(243,201,105,${0.38 * t})`;
        ctx.fillRect(10, -ef.r * 0.32, ef.r * 0.72, ef.r * 0.64);
        ctx.fillStyle = `rgba(255,241,176,${0.6 * t})`;
        ctx.fillRect(18, -ef.r * 0.22, ef.r * 0.45, ef.r * 0.44);
      }
      ctx.restore();
    }
    if (ef.type === "nova" || ef.type === "fire") {
      ctx.strokeStyle = ef.type === "fire" ? `rgba(255,128,54,${0.7 * t})` : `rgba(184,120,255,${0.8 * t})`;
      ctx.lineWidth = ef.type === "fire" ? 12 : 5;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (ef.type === "fire" ? 0.85 : 1 - t * 0.25), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ef.type === "ring") {
      ctx.strokeStyle = `rgba(255,240,168,${0.85 * t})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (1 - t * 0.35), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ef.type === "warning") {
      ctx.strokeStyle = `${ef.color || "rgba(255,79,109,1)"}`;
      ctx.globalAlpha = 0.65 * t;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (1.2 - t * 0.2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (ef.type === "groundAoE") {
      const armed = ef.age >= ef.triggerAt;
      ctx.save();
      ctx.globalAlpha = armed ? 0.42 * t : 0.22 + 0.2 * Math.sin(now() / 90);
      ctx.fillStyle = ef.color || "#ff4f6d";
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = armed ? "#ffffff" : ef.color || "#ff4f6d";
      ctx.lineWidth = armed ? 7 : 4;
      ctx.setLineDash(armed ? [] : [10, 8]);
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (armed ? 1.03 : 0.82 + ef.age / ef.triggerAt * 0.18), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (ef.type === "chargeTrail") {
      ctx.save();
      ctx.globalAlpha = 0.55 * t;
      ctx.strokeStyle = ef.color || "#ff4f6d";
      ctx.lineWidth = Math.max(8, ef.r * 0.55);
      ctx.beginPath();
      ctx.moveTo(ef.x, ef.y);
      ctx.lineTo(ef.x2, ef.y2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (["bonePrison", "bloodRitual", "mawPulse", "gearSpin", "hiveCloud", "stormEye", "mirrorFlash", "lavaMark", "frostBloom", "voidRift"].includes(ef.type)) {
      drawBossEffectTexture(ef, t);
    }
  }
}

function drawBossEffectTexture(ef, t) {
  ctx.save();
  ctx.translate(ef.x, ef.y);
  ctx.globalAlpha = Math.max(0, t);
  ctx.strokeStyle = ef.color || "#ff4f6d";
  ctx.fillStyle = ef.color || "#ff4f6d";
  ctx.lineWidth = 4;
  if (ef.type === "bonePrison") {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(ef.r * 0.55, -3, ef.r * 0.42, 6);
      ctx.fillRect(ef.r * 0.85, -10, 8, 20);
      ctx.restore();
    }
  }
  if (ef.type === "bloodRitual") {
    ctx.beginPath();
    ctx.arc(0, 0, ef.r * (1 - t * 0.2), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.fillRect(Math.cos(a) * ef.r * 0.65 - 5, Math.sin(a) * ef.r * 0.65 - 5, 10, 10);
    }
  }
  if (ef.type === "mawPulse") {
    ctx.strokeRect(-ef.r * 0.55, -ef.r * 0.25, ef.r * 1.1, ef.r * 0.5);
    ctx.fillStyle = "#061719";
    ctx.fillRect(-ef.r * 0.35, -8, ef.r * 0.7, 16);
  }
  if (ef.type === "gearSpin") {
    ctx.rotate(now() / 200);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.fillRect(Math.cos(a) * ef.r * 0.7 - 5, Math.sin(a) * ef.r * 0.7 - 5, 10, 10);
    }
    ctx.beginPath();
    ctx.arc(0, 0, ef.r * 0.52, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ef.type === "hiveCloud") {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      ctx.globalAlpha = 0.18 * t;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * ef.r * 0.35, Math.sin(a) * ef.r * 0.35, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ef.type === "stormEye") {
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(0, -4, ef.r, 8);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ef.type === "mirrorFlash") {
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-ef.r * 0.45, -ef.r * 0.45, ef.r * 0.9, ef.r * 0.9);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(-4, -ef.r * 0.5, 8, ef.r);
  }
  if (ef.type === "lavaMark") {
    ctx.fillStyle = "rgba(255,138,61,0.3)";
    ctx.beginPath();
    ctx.arc(0, 0, ef.r * (1 - t * 0.25), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(-ef.r * 0.35, -6, ef.r * 0.7, 12);
  }
  if (ef.type === "frostBloom") {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(8, -3, ef.r * 0.75, 6);
      ctx.restore();
    }
  }
  if (ef.type === "voidRift") {
    ctx.strokeStyle = "#b878ff";
    ctx.beginPath();
    ctx.arc(0, 0, ef.r * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#06020d";
    ctx.fillRect(-ef.r * 0.28, -ef.r * 0.28, ef.r * 0.56, ef.r * 0.56);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawParticles() {
  for (const pt of state.particles) {
    const alpha = 1 - pt.age / pt.life;
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(pt.x, pt.y, 4, 4);
    ctx.globalAlpha = 1;
  }
}

function drawHud() {
  if (!state.player) return;
  const p = state.player;
  drawBar(20, 18, 210, 14, p.hp / p.maxHp, "#6fd68a");
  drawBar(20, 38, 210, 8, Math.min(1, state.xp / (60 + state.level * 18)), "#6fb7ff");
  ctx.fillStyle = "#f7e7b6";
  ctx.font = "16px Courier New";
  ctx.fillText(`关卡 ${state.room}  ${state.currentRoom.name || "普通战斗"}  等级 ${state.level}  得分 ${state.score}`, 20, 66);
  const skill = HERO_SKILLS[p.hero.id];
  const cd = Math.max(0, Math.ceil((skill.cooldown * (p.skillCooldownBonus || 1) - (now() - p.lastSkill)) / 1000));
  ctx.fillText(`技能 ${skill.name}：${cd > 0 ? cd + "s" : "可用"}  Shift：${p.guardType}`, 20, 88);
  if (isDefending()) ctx.fillText(`${p.guardType}中`, 20, 110);
  if (state.paused) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#f3c969";
    ctx.font = "42px Courier New";
    ctx.fillText("暂停", W / 2 - 45, H / 2);
  }
}

function drawBar(x, y, w, h, pct, color) {
  ctx.fillStyle = "#0c0910";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(pct, 0, 1), h - 4);
  ctx.strokeStyle = "#6c4b36";
  ctx.strokeRect(x, y, w, h);
}

function renderHeroes() {
  heroList.innerHTML = "";
  for (const hero of HEROES) {
    const unlocked = state.meta.unlocked.includes(hero.id);
    const card = document.createElement("div");
    card.className = `hero-card ${state.selectedHero.id === hero.id ? "active" : ""} ${unlocked ? "" : "locked"}`;
    card.innerHTML = `<strong>${unlocked ? hero.name : "未解锁：" + hero.name}</strong><span>${unlocked ? hero.desc : "提高最高分可解锁该职业。"}</span>`;
    card.addEventListener("click", () => {
      if (!unlocked) return;
      state.selectedHero = hero;
      renderHeroes();
      if (!state.running && !state.upgradesPending) {
        state.player = makePlayer(hero);
        renderStats();
      }
    });
    heroList.appendChild(card);
  }
}

function renderStats() {
  const p = state.player || makePlayer(state.selectedHero);
  statsEl.innerHTML = `
    <div class="stat-card">最高分：${state.meta.highScore || 0}　已解锁：${state.meta.unlocked.length} / ${HEROES.length}</div>
    <div class="stat-card">角色：${p.hero.name}</div>
    <div class="stat-card">生命：${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}</div>
    <div class="stat-card">攻击：${Math.round(p.damage)}　冷却：${Math.round(p.cooldown)}ms　吸血：${Math.round((p.lifeSteal || 0) * 100)}%</div>
    <div class="stat-card">技能：${HERO_SKILLS[p.hero.id]?.name || "无"}　防御：${p.guardType}</div>
    <div class="stat-card">关卡：${state.room}　房间：${state.currentRoom.name || "普通战斗"}</div>
    <div class="stat-card">等级：${state.level}　经验：${state.xp}　被动：${state.inventory.length}</div>
  `;
}

function renderUpgradeChoices(choices) {
  upgradeList.innerHTML = "";
  if (!choices.length) {
    upgradeList.innerHTML = `<div class="upgrade-card"><span>清空当前关卡后出现升级选项。</span></div>`;
    return;
  }
  for (const choice of choices) {
    const btn = document.createElement("button");
    btn.className = "upgrade-card";
    btn.innerHTML = `<strong>${choice.name}</strong><span>${choice.text}</span>`;
    btn.addEventListener("click", () => chooseUpgrade(choice));
    upgradeList.appendChild(btn);
  }
}

function renderRoomChoices(choices) {
  roomList.innerHTML = "";
  if (!choices.length) {
    roomList.innerHTML = `<div class="room-card"><span>选择升级后出现下一房间。</span></div>`;
    return;
  }
  for (const room of choices) {
    const btn = document.createElement("button");
    btn.className = `room-card ${room.type === "boss" ? "boss" : ""}`;
    btn.innerHTML = `<strong>${room.icon} ${room.name}</strong><span>${room.desc}</span>`;
    btn.addEventListener("click", () => chooseRoom(room));
    roomList.appendChild(btn);
  }
}

function renderLootChoices(choices, force = false) {
  if (!force && state.lootedThisReward) return;
  itemList.innerHTML = "";
  if (!choices.length) {
    renderItems();
    return;
  }
  for (const item of choices) {
    const btn = document.createElement("button");
    btn.className = `item-card ${item.rarity}`;
    btn.innerHTML = `<strong>${item.name}</strong><span>${item.text}</span>`;
    btn.addEventListener("click", () => {
      item.apply(state.player);
      state.inventory.push(item);
      state.lootedThisReward = true;
      burst(state.player.x, state.player.y, item.rarity === "legendary" ? "#f3c969" : "#b878ff", 18);
      renderItems();
    });
    itemList.appendChild(btn);
  }
}

function renderItems() {
  if (!state.inventory.length) {
    itemList.innerHTML = `<div class="item-card"><span>尚未获得装备。普通房有概率掉落，精英与 Boss 奖励更高。</span></div>`;
    return;
  }
  itemList.innerHTML = state.inventory
    .slice(-6)
    .map(item => `<div class="item-card ${item.rarity}"><strong>${item.name}</strong><span>${item.text}</span></div>`)
    .join("");
}

function loop(timestamp) {
  const dt = Math.min(40, timestamp - state.lastTime || 16.67);
  state.lastTime = timestamp;
  update(dt);
  draw();
  renderStats();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", event => {
  state.keys.add(event.code);
  if (event.code === "Space") {
    event.preventDefault();
    attack();
  }
  if (event.code === "KeyE") {
    event.preventDefault();
    useSkill();
  }
  if ((event.code === "ShiftLeft" || event.code === "ShiftRight") && !event.repeat) {
    event.preventDefault();
    useDefenseAction();
  }
  if (event.code === "KeyP") {
    state.paused = !state.paused;
  }
});

window.addEventListener("keyup", event => state.keys.delete(event.code));

canvas.addEventListener("mousemove", event => {
  const rect = canvas.getBoundingClientRect();
  state.touch.autoAim = false;
  state.mouse.x = ((event.clientX - rect.left) / rect.width) * W;
  state.mouse.y = ((event.clientY - rect.top) / rect.height) * H;
});

canvas.addEventListener("mousedown", event => {
  if (event.button === 0) {
    state.mouse.down = true;
    attack();
  }
});

window.addEventListener("mouseup", () => {
  state.mouse.down = false;
});

function setTouchButtonActive(button, active) {
  if (!button) return;
  button.classList.toggle("active", active);
}

function handleTouchButton(button) {
  const key = button.dataset.touchKey;
  const action = button.dataset.touchAction;
  state.touch.active = true;
  state.touch.autoAim = true;
  if (key) state.keys.add(key);
  if (action === "attack") {
    state.mouse.down = true;
    attack();
  }
  if (action === "skill") useSkill();
  if (action === "guard") useDefenseAction();
}

function releaseTouchButton(button) {
  const key = button.dataset.touchKey;
  const action = button.dataset.touchAction;
  if (key) state.keys.delete(key);
  if (action === "attack") state.mouse.down = false;
}

for (const button of touchButtons) {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    setTouchButtonActive(button, true);
    handleTouchButton(button);
  });
  button.addEventListener("pointerup", event => {
    event.preventDefault();
    setTouchButtonActive(button, false);
    releaseTouchButton(button);
  });
  button.addEventListener("pointercancel", () => {
    setTouchButtonActive(button, false);
    releaseTouchButton(button);
  });
  button.addEventListener("contextmenu", event => event.preventDefault());
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);
overlayBtn.addEventListener("click", () => {
  if (state.upgradesPending) return;
  if (state.roomChoicePending) {
    overlay.classList.add("hidden");
    return;
  }
  startGame();
});

renderHeroes();
state.player = makePlayer(state.selectedHero);
renderStats();
renderUpgradeChoices([]);
renderRoomChoices([]);
renderItems();
requestAnimationFrame(loop);
