// Toàn bộ nội dung dạy học và nuôi kiến. Sửa chữ ở đây là app đổi theo.
// Mỗi "voice id" trỏ tới một đoạn trong audio/voice-index.json.

// 84 tranh, xếp đúng thứ tự trong img/words-1.webp và img/words-2.webp (7 cột x 6 hàng).
export const PICS = [
  'ant shirt eat teapot cow fish cricket lamp baby frog hen flower marbles leaf honey mushroom bee snail chili battery apple turtle caterpillar nest papaya watermelon elephant van nurse duck egg grapes hat jam kite orange queen rain umbrella fox yoyo zebra',
  'dad sing teacher walk pear custardapple bow cicada grandma flag rock eggplant grass draw jar mom carrot basket log bud dog house starfruit rabbit pho corn listen tea chair gift seeds shrimp cake tunnel butterfly sun bed leg pig bug nut tree',
  'crow yarn teddy letter four ear deer whistle broom chopsticks swim bat bag mountain hand shoes cloud star cat candy greens mop buffalo tent axe sheep bath firefly ricebowl icecream night bird needle tower bike',
  'schoolbag shark tiger box classroom sandals stove tweezers camera lotus table guitar snake towel scale pants foot chick conicalhat ferret candle worm fan eye racket parrot centipede jackfruit mandarin pen blackboard moon teeth ball peacock',
  'river barrel dinosaur ginger shovel peanut musicnote gecko gacfruit squirrel toad cup daisy squid lemon glasses book calendar chain plate sugarcane crab horse banana mosquito pomelo net syringe bib sea swallow well gong myna card',
  'circustent sailboat dragonfly bell mouse hoe eel garden mirror luffa slide ruler comb lock lily ship sweetpotato pinwheel windingroad elbow train curlyhair peachblossom mosquitonet boat scarf muntjac toothpaste tv tophat snowflake jacket pot truck applecut'
].map(s => s.split(' '));

// ---------- Chữ cái ----------
// [chữ, giọng đọc âm, từ, giọng đọc từ, tranh]
export const LETTERS_VI = [
  ['a','l_a','áo','w_ao','shirt'],['ă','l_aw','ăn','w_an','eat'],['â','l_aa','ấm','w_am','teapot'],
  ['b','l_b','bò','v_bò','cow'],['c','l_c','cá','v_cá','fish'],['d','l_d','dế','v_dế','cricket'],
  ['đ','l_dd','đèn','w_den','lamp'],['e','l_e','em bé','w_embe','baby'],['ê','l_ee','ếch','w_ech','frog'],
  ['g','l_g','gà','v_gà','hen'],['h','l_h','hoa','w_hoa','flower'],['i','l_i','bi','v_bi','marbles'],
  ['k','l_k','kiến','v_kiến','ant'],['l','l_l','lá','v_lá','leaf'],['m','l_m','mật','v_mật','honey'],
  ['n','l_n','nấm','v_nấm','mushroom'],['o','l_o','ong','w_ong','bee'],['ô','l_oo','ốc','w_oc','snail'],
  ['ơ','l_ow','ớt','w_ot','chili'],['p','l_p','pin','w_pin','battery'],['q','l_q','quả táo','w_quatao','apple'],
  ['r','l_r','rùa','w_rua','turtle'],['s','l_s','sâu','v_sâu','caterpillar'],['t','l_t','tổ','v_tổ','nest'],
  ['u','l_u','đu đủ','w_dudu','papaya'],['ư','l_uw','dưa','w_dua','watermelon'],['v','l_v','voi','w_voi','elephant'],
  ['x','l_x','xe','v_xe','van'],['y','l_y','y tá','w_yta','nurse']
];
export const LETTERS_EN = [
  ['a','ant','ant'],['b','bee','bee'],['c','cow','cow'],['d','duck','duck'],['e','egg','egg'],['f','fish','fish'],
  ['g','grapes','grapes'],['h','hat','hat'],['i','insect','bug'],['j','jam','jam'],['k','kite','kite'],['l','leaf','leaf'],
  ['m','mushroom','mushroom'],['n','nest','nest'],['o','orange','orange'],['p','papaya','papaya'],['q','queen','queen'],
  ['r','rain','rain'],['s','snail','snail'],['t','turtle','turtle'],['u','umbrella','umbrella'],['v','van','van'],
  ['w','watermelon','watermelon'],['x','fox','fox'],['y','yo-yo','yoyo'],['z','zebra','zebra']
].map(([c, w, p]) => [c, 'p_' + c, w, 'e_' + w, p]);

// ---------- Nối vần ----------
export const TONES = [
  { id: 'ngang', name: 'ngang', mark: '',  color: '#6f7f86' },
  { id: 'huyen', name: 'huyền', mark: '\u0300', color: '#2c7fb8' },
  { id: 'sac',   name: 'sắc',   mark: '\u0301', color: '#d8432b' },
  { id: 'hoi',   name: 'hỏi',   mark: '\u0309', color: '#8a55b0' },
  { id: 'nga',   name: 'ngã',   mark: '\u0303', color: '#c9790c' },
  { id: 'nang',  name: 'nặng',  mark: '\u0323', color: '#3c8a4a' }
];
// "bà:b+a>ba`huyen:grandma" = tiếng : phụ âm + vần > tiếng ngang ` thanh : tranh
const V = s => s.trim().split(/\s+/).map(x => {
  const [w, how, pic] = x.split(':');
  const [parts, rest] = how.split('>');
  const [on, rime] = parts.split('+');
  const [flat, tone] = (rest || '').split('`');
  return { w, on, rime, flat: flat || w, tone: tone || 'ngang', pic, lang: 'vi' };
});
export const BLEND_VI = [
  V('ba:b+a:dad bi:b+i:marbles ca:c+a:sing cô:c+ô:teacher đi:đ+i:walk lê:l+ê:pear na:n+a:custardapple nơ:n+ơ:bow ve:v+e:cicada xe:x+e:van'),
  V('bà:b+a>ba`huyen:grandma bò:b+o>bo`huyen:cow cá:c+a>ca`sac:fish gà:g+a>ga`huyen:hen cờ:c+ơ>cơ`huyen:flag bé:b+e>be`sac:baby dế:d+ê>dê`sac:cricket lá:l+a>la`sac:leaf đá:đ+a>đa`sac:rock cà:c+a>ca`huyen:eggplant'),
  V('tổ:t+ô>tô`hoi:nest cỏ:c+o>co`hoi:grass mũ:m+u>mu`nga:hat vẽ:v+e>ve`nga:draw lọ:l+o>lo`nang:jar mẹ:m+e>me`nang:mom bọ:b+o>bo`nang:bug rổ:r+ô>rô`hoi:basket gỗ:g+ô>gô`nga:log nụ:n+u>nu`nang:bud'),
  V('chó:ch+o>cho`sac:dog nhà:nh+a>nha`huyen:house khế:kh+ê>khê`sac:starfruit thỏ:th+o>tho`hoi:rabbit phở:ph+ơ>phơ`hoi:pho ngô:ng+ô:corn nghe:ngh+e:listen trà:tr+a>tra`huyen:tea ghế:gh+ê>ghê`sac:chair quà:qu+a>qua`huyen:gift'),
  V('kiến:k+iên>kiên`sac:ant hạt:h+át>hát`nang:seeds mật:m+ất>mất`nang:honey sâu:s+âu:caterpillar tôm:t+ôm:shrimp bánh:b+anh>banh`sac:cake trứng:tr+ưng>trưng`sac:egg nấm:n+âm>nâm`sac:mushroom hang:h+ang:tunnel bướm:b+ươm>bươm`sac:butterfly')
];
export const ONSET_VOICE = { b:'l_b',c:'l_c',d:'l_d','đ':'l_dd',g:'l_g',h:'l_h',k:'l_c',l:'l_l',m:'l_m',n:'l_n',r:'l_r',s:'l_s',t:'l_t',v:'l_v',x:'l_x',
  gi:'l_gi',p:'l_p',ch:'l_ch',nh:'l_nh',kh:'l_kh',th:'l_th',ph:'l_ph',tr:'l_tr',ng:'l_ng',ngh:'l_ng',gh:'l_g',qu:'l_qu' };
export const RIME_VOICE = { a:'l_a',e:'l_e','ê':'l_ee',i:'l_i',o:'l_o','ô':'l_oo','ơ':'l_ow',u:'l_u','iên':'r_ien','át':'r_at','ất':'r_aat','âu':'r_au','ôm':'r_om','anh':'r_anh','ưng':'r_ung','âm':'r_am','ang':'r_ang','ươm':'r_uom' };
const E_ = s => s.trim().split(/\s+/).map(x => { const [w, parts, pic] = x.split(':'); return { w, parts: parts.split('+'), pic: pic || w, lang: 'en' }; });
export const BLEND_EN = [
  E_('ant:a+n+t hat:h+a+t jam:j+a+m van:v+a+n'),
  E_('bed:b+e+d leg:l+e+g pig:p+i+g red:r+e+d'),
  E_('dog:d+o+g fox:f+o+x log:l+o+g box:b+o+x:gift'),
  E_('sun:s+u+n bug:b+u+g cup:c+u+p:tea nut:n+u+t'),
  E_('bee:b+ee tree:t+r+ee leaf:l+ea+f fish:f+i+sh')
];
export const PHONE_VOICE = { ee: 'p_ee', ea: 'p_ee', sh: 'p_sh' };

export const TONE_SETS = ['ba bà bá bả bã bạ','ma mà má mả mã mạ','la là lá lả lã lạ','bo bò bó bỏ bõ bọ','be bè bé bẻ bẽ bẹ','đo đò đó đỏ đõ đọ'].map(s => s.split(' '));

// ---------- Tập đọc ----------
export const STORIES = [
  { id: 's1', vi: 'Giọt mật vàng', en: 'The golden drop', pic: 'honey', scene: 'honey', lines: [
    ['Kiến bé đi ra cửa tổ.', 'The little ant goes out.'],
    ['Kiến rung râu. Có mùi gì thơm quá!', 'She wiggles her antennae. What is that yummy smell?'],
    ['A, một giọt mật vàng!', 'Look, a drop of golden honey!'],
    ['Kiến uống no, rồi về gọi bạn.', 'She drinks, then goes home to call her friends.'],
    ['Cả đàn đi theo một hàng dài.', 'The ants walk in a long line.'],
    ['Về tổ, ai cũng có phần.', 'Back home, everyone gets some.']] },
  { id: 's2', vi: 'Hạt gạo to', en: 'The big grain of rice', pic: 'seeds', scene: 'rice', lines: [
    ['Kiến thấy một hạt gạo to.', 'The ant finds a big grain of rice.'],
    ['Kiến đẩy. Kiến kéo. Hạt gạo không đi.', 'She pushes. She pulls. The rice does not move.'],
    ['Bạn kiến tới. Một, hai, ba!', 'Her friends come. One, two, three!'],
    ['Hạt gạo đi rồi!', 'The rice is moving!'],
    ['Cả đàn khiêng gạo về kho.', 'They carry it home together.'],
    ['Nhỏ mà cùng làm thì thành khỏe.', 'Small ants are strong together.']] },
  { id: 's3', vi: 'Kiến chúa và đàn con', en: 'The queen and her babies', pic: 'egg', scene: 'nest', lines: [
    ['Kiến chúa ở phòng sâu trong tổ.', 'The queen lives deep in the nest.'],
    ['Kiến chúa đẻ trứng bé xíu.', 'She lays tiny eggs.'],
    ['Trứng nở ra ấu trùng trắng.', 'The eggs become white larvae.'],
    ['Kiến thợ cho ấu trùng ăn.', 'The workers feed the larvae.'],
    ['Ấu trùng ngủ, thành nhộng.', 'The larvae sleep and become pupae.'],
    ['Rồi một chú kiến mới bò ra!', 'Then a new ant comes out!']] },
  { id: 's4', vi: 'Kiến lính giữ nhà', en: 'The brave soldiers', pic: 'ant', scene: 'spider', lines: [
    ['Có con nhện to tới sân kiến.', 'A big spider comes to the ants.'],
    ['Kiến thợ sợ quá, chạy về tổ.', 'A worker is scared and runs home.'],
    ['Bạn ơi, có nhện! Có nhện!', 'Friends, a spider! A spider!'],
    ['Kiến lính đầu to chạy ra.', 'The big-headed soldiers run out.'],
    ['Cả đàn cùng đuổi con nhện đi.', 'Together they chase the spider away.'],
    ['Cảm ơn kiến lính! Nhà mình vui rồi.', 'Thank you, soldiers! Our home is safe.']] }
];

// ---------- Bài hát ---------- (thời gian từng chữ nằm ở audio/voice-index.json)
export const SONGS = [
  { id: 'song_ants_vi', lang: 'vi', title: 'Đàn kiến nhỏ', pic: 'ant', lines: ['Một chú kiến bò ra cửa','Hai chú kiến rủ nhau đi','Ba chú kiến tìm thấy mật','Thơm ơi là thơm, mật gì?','Kiến ơi, kiến à, mình cùng tha','Hạt to hạt nhỏ mang về nhà','Kiến ơi, kiến à, mình cùng ca','Là lá la, là la la','La la la'] },
  { id: 'song_blend_vi', lang: 'vi', title: 'Nối vần vui', pic: 'grandma', lines: ['Bờ a ba, ba ba ba','Ba huyền bà, bà ơi bà','Cờ a ca, ca sắc cá','Lờ a la, la sắc lá','Nối vần nào, nối vần vui','Chữ đi hàng một, kiến ơi','Ghép vào là thành tiếng rồi','Đọc to lên, bé ơi!','Bé ơi!'] },
  { id: 'song_ants_en', lang: 'en', title: 'Four little ants', pic: 'nest', lines: ['One little ant comes out to see','Two little ants climb up a tree','Three little ants find a grain of rice','Four little ants say, mmm, so nice!','March, march, carry it home','No little ant works all alone','Push, push, pull, pull, one, two, three','Hurry on home to the colony!'] },
  { id: 'song_abc_en', lang: 'en', title: 'A is for ant', pic: 'bee', lines: ['A, A, A is for ant','B, B, B is for bee','C, C, C is for corn','Sing it now with me!','D, D, D is for dig','D, D, D is for dig','E, E, E is for egg','E, E, E is for egg','F, F, F is for food','Wiggle every leg!','Letters in a line, marching by,','marching by','A, B, C, D, E, F, reaching for the sky,','reaching for the sky!'] }
];

// ---------- Món ăn ----------
// kind: drink = uống tại chỗ; crumb = cắn vụn tha về; carry = khiêng nguyên cả miếng;
//       avoid = tránh xa; ignore = sờ thử rồi bỏ đi. love: mức hấp dẫn 0..1. good: 'sweet' | 'protein' | 'seed' | 'water'
export const FOODS = [
  { id:'honey', vi:'giọt mật ong', en:'honey', kind:'drink', love:1, good:'sweet', group:'sweet', color:0xf0a010, smell:9 },
  { id:'sugar', vi:'viên đường', en:'sugar', kind:'crumb', love:.95, good:'sweet', group:'sweet', color:0xffffff, smell:6 },
  { id:'apple', vi:'miếng táo', en:'apple', kind:'crumb', love:.75, good:'sweet', group:'sweet', color:0xf6e7b0, smell:7 },
  { id:'banana', vi:'lát chuối', en:'banana', kind:'crumb', love:.9, good:'sweet', group:'sweet', color:0xf7e08a, smell:11 },
  { id:'watermelon', vi:'miếng dưa hấu', en:'watermelon', kind:'crumb', love:.85, good:'sweet', group:'sweet', color:0xe8413e, smell:8 },
  { id:'grape', vi:'quả nho', en:'grape', kind:'crumb', love:.7, good:'sweet', group:'sweet', color:0x6b2f86, smell:6 },
  { id:'rice', vi:'hạt gạo', en:'rice', kind:'carry', love:.6, good:'seed', group:'seed', color:0xfaf6e8, smell:5 },
  { id:'sesame', vi:'hạt vừng', en:'sesame seed', kind:'carry', love:.75, good:'seed', group:'seed', color:0xe9cf96, smell:5 },
  { id:'peanut', vi:'hạt lạc', en:'peanut', kind:'crumb', love:.85, good:'seed', group:'seed', color:0xd9a15c, smell:7 },
  { id:'corn', vi:'hạt ngô', en:'corn', kind:'crumb', love:.6, good:'seed', group:'seed', color:0xf6c22d, smell:5 },
  { id:'bread', vi:'vụn bánh mì', en:'bread crumb', kind:'carry', love:.8, good:'seed', group:'seed', color:0xd9a766, smell:6 },
  { id:'cheese', vi:'miếng phô mai', en:'cheese', kind:'crumb', love:.85, good:'protein', group:'protein', color:0xf9c846, smell:8 },
  { id:'egg', vi:'lòng đỏ trứng', en:'egg yolk', kind:'crumb', love:.9, good:'protein', group:'protein', color:0xf5a623, smell:7 },
  { id:'cricket', vi:'con dế', en:'cricket', kind:'carry', love:1, good:'protein', group:'protein', color:0x6b4226, smell:10 },
  { id:'shrimp', vi:'con tôm', en:'shrimp', kind:'crumb', love:.95, good:'protein', group:'protein', color:0xf58d6a, smell:10 },
  { id:'water', vi:'giọt nước', en:'water', kind:'drink', love:.7, good:'water', group:'try', color:0x9fd8ee, smell:5 },
  { id:'lemon', vi:'lát chanh', en:'lemon', kind:'avoid', love:0, group:'try', color:0xd9e04a, smell:5 },
  { id:'chili', vi:'quả ớt', en:'chili', kind:'avoid', love:0, group:'try', color:0xd9281e, smell:5 },
  { id:'cinnamon', vi:'que quế', en:'cinnamon', kind:'avoid', love:0, group:'try', color:0x8a4b22, smell:6 },
  { id:'marble', vi:'viên bi', en:'marble', kind:'ignore', love:0, group:'try', color:0x3a7bd5, smell:5 }
];
export const FOOD_GROUPS = [['sweet','Đồ ngọt','Sweet'],['seed','Hạt và bánh','Seeds'],['protein','Đồ đạm','Protein'],['try','Thử xem','Try it']];

export const FACTS = {
  food: {
    vi: ['Mật ong ngọt lịm, kiến chụm lại uống, bụng căng tròn!','Đường ngọt, kiến gặm từng hạt nhỏ mang về tổ.','Táo mọng nước, kiến liếm nước ngọt của quả táo.','Chuối chín thơm lừng, kiến ngửi thấy từ xa!','Dưa hấu to quá, kiến đi gọi thật nhiều bạn.','Quả nho tròn, kiến phải cắn thủng vỏ trước đã.','Hạt gạo dài, mấy chú kiến cùng khiêng về kho.','Hạt vừng bé tí, một chú kiến tha một mình cũng được!','Hạt lạc to, kiến đầu to cắn vụn ra rồi tha về.','Hạt ngô cứng lắm, kiến lính dùng hàm khỏe để cắn.','Vụn bánh mì nhẹ tênh, kiến tha đi nhanh thoăn thoắt.','Phô mai béo và nhiều đạm, kiến rất thích!','Trứng có nhiều đạm, giúp ấu trùng mau lớn.','Con dế to hơn kiến rất nhiều, cả đàn phải cùng khiêng.','Tôm có nhiều đạm, kiến cắt từng miếng nhỏ mang về.','Kiến cũng khát đấy, kiến đứng quanh giọt nước để uống.','Mùi vỏ chanh nồng quá, kiến tránh xa!','Ớt cay quá, kiến quay đầu đi chỗ khác!','Quế thơm với mình, nhưng kiến lại không thích mùi này.','Viên bi không ăn được, kiến sờ thử bằng râu rồi bỏ đi.'],
    en: ['Sweet honey, the ants drink until their tummies are round!','The ants carry sugar home, one tiny grain at a time.','Juicy apple, the ants lick the sweet juice!','Ripe banana, the ants can smell it from far away!','It is so big, the ants call lots of friends!','The ants must bite through the grape skin first.','A few ants carry the rice together.','So tiny, one ant can carry it alone!','The big-headed ants bite the peanut into crumbs.','Corn is very hard, soldier ants use their strong jaws.','Bread crumbs are light, the ants run home with them!','Cheese is full of protein, ants like it a lot!','Egg helps the baby ants grow.','The cricket is huge, the whole team must work together!','The ants cut the shrimp into little pieces.','Ants get thirsty too, they stand around the drop and drink.','The lemon smell is too strong, the ants stay away!','Hot chili, the ants turn around!','Cinnamon smells nice to us, but ants do not like it.','A marble is not food, the ants touch it and walk away.'] }
};
// Phòng trong tổ, bộ phận cơ thể, và các kiểu kiến: [id, vi, en, câu vi, câu en]
export const INFO = [
  ['r_queen','phòng kiến chúa',"the queen's room",'Kiến chúa to nhất tổ, và đẻ trứng suốt ngày.','The queen is the biggest, and she lays eggs all day long.'],
  ['r_nursery','phòng em bé','the nursery','Trứng, ấu trùng và nhộng nằm ở đây, có kiến thợ chăm sóc.','Eggs, larvae and pupae live here, and workers take care of them.'],
  ['r_store','kho thức ăn','the pantry','Kiến cất hạt và thức ăn vào kho này.','The ants keep seeds and food here.'],
  ['r_rest','phòng nghỉ','the resting room','Kiến cũng ngủ đấy, mỗi giấc chỉ vài phút thôi.','Ants sleep too, but each nap is only a few minutes long.'],
  ['r_trash','phòng rác','the trash room','Kiến rất sạch sẽ, rác được để riêng một chỗ.','Ants are very tidy, they keep trash in its own place.'],
  ['b_head','đầu','head','Đầu kiến có mắt, có râu và có hàm.','The head has eyes, antennae and jaws.'],
  ['b_antenna','râu','antennae','Kiến dùng râu để ngửi, để sờ và để nói chuyện.','Ants smell, touch and talk with their antennae.'],
  ['b_eye','mắt','eyes','Mắt kiến ghép từ rất nhiều mắt nhỏ.','Each eye is made of many tiny eyes.'],
  ['b_jaw','hàm','jaws','Hàm giống cái kìm, để cắn, để cắt và để tha đồ.','Jaws bite, cut and carry.'],
  ['b_thorax','ngực','thorax','Cả sáu cái chân đều mọc ra từ ngực.','All six legs grow from the thorax.'],
  ['b_waist','eo','waist','Eo kiến nhỏ xíu, nên kiến xoay người rất dẻo.','The tiny waist helps the ant bend and turn.'],
  ['b_belly','bụng','belly','Trong bụng có một dạ dày riêng, để mang thức ăn về cho bạn.','The belly has an extra stomach, to carry food for friends.'],
  ['b_leg','chân','legs','Kiến có sáu chân, đầu chân có móc để bám tường.','Ants have six legs, with little hooks for climbing.'],
  ['k_worker','kiến thợ','worker','Kiến thợ đi kiếm ăn, đào tổ và chăm em.','Workers find food, dig, and care for the babies.'],
  ['k_soldier','kiến lính','soldier','Kiến lính có cái đầu thật to và hàm thật khỏe.','Soldiers have very big heads and strong jaws.'],
  ['k_queen','kiến chúa','queen','Kiến chúa là mẹ của cả đàn.','The queen is the mother of the whole colony.'],
  ['k_egg','trứng','egg','Trứng kiến màu trắng và bé xíu.','Ant eggs are white and very, very tiny.'],
  ['k_larva','ấu trùng','larva','Ấu trùng không có chân, kiến thợ phải bón cho ăn.','The larva has no legs, so workers feed it.'],
  ['k_pupa','nhộng','pupa','Nhộng nằm im, đang biến thành kiến lớn.','The pupa lies still while it turns into an ant.']
];
export const SAY = [
  ['welcome','Chào bé, đây là nhà của đàn kiến!','Hello, welcome to the ant house!'],
  ['feed','Bé chọn một món, rồi chạm xuống đất để thả cho kiến nhé!','Pick a food, then tap the ground to feed the ants!'],
  ['like','Kiến thích lắm!','The ants love it!'],
  ['trail','Kiến đang gọi thêm bạn kìa!','Look, the ants are calling their friends!'],
  ['dislike','Ôi, kiến không thích món này!','Oh, the ants do not like this one!'],
  ['ignore','Kiến không ăn món này đâu.','The ants do not eat this.'],
  ['repeat','Bé đọc theo nào!','Now you say it!'],
  ['great','Giỏi quá!','Great job!'],
  ['right','Đúng rồi!',"That's right!"],
  ['again','Mình thử lại nhé!',"Let's try again!"],
  ['join','Chạm vào từng chú kiến để nghe, rồi ghép lại nhé!','Tap each ant to hear its sound, then put them together!'],
  ['tone','Nghe xem tiếng này đi lên hay đi xuống nào.','Listen, does the sound go up or down?'],
  ['find','Bé tìm giúp kiến nhé!','Can you help the ants find it?'],
  ['born','Một chú kiến mới vừa ra đời!','A new ant is born!'],
  ['nest','Mình cùng xuống xem trong tổ nào!',"Let's look inside the nest!"],
  ['model','Đây là một chú kiến phóng to.','This is an ant, made very big.'],
  ['sing','Cùng hát với đàn kiến nào!',"Let's sing with the ants!"],
  ['tapword','Chạm vào một từ để nghe lại nhé.','Tap a word to hear it again.'],
  ['alarm','Có kẻ lạ! Kiến thợ chạy về báo, gọi kiến lính ra!','Danger! The workers run home to call the soldiers!'],
  ['caught','Ôi, một bạn kiến bị bắt rồi! Mau cứu bạn!','Oh no, an ant is caught! Hurry, save her!'],
  ['slip','Ôi, một bạn kiến trượt xuống hố cát rồi!','Oh no, an ant slipped into the sand pit!'],
  ['saved','Bạn kiến được cứu rồi!','The ant is safe now!'],
  ['won','Kiến lính giỏi quá! Kẻ thù chạy mất rồi!','Well done, soldiers! The enemy ran away!'],
  ['hungry','Đàn kiến đang đói, bé cho kiến ăn nhé!','The ants are hungry, please feed them!']
];
