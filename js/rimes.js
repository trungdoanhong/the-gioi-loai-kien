// Đủ các vần tiếng Việt, chia theo chặng. Mỗi vần: "tiếng = cụm từ = tranh ; ..."
const T = s => s.trim().split('\n').map(l => { const [r, rest] = l.trim().split('|'); return { r: r.trim(), words: rest.split(';').map(x => { const [w, say, pic] = x.split('=').map(y => y.trim()); return { w, say, pic }; }) }; });
export const STAGES = [
  { id: 'don', name: 'Một chữ', pic: 'cow', rimes: T(`a|bà=bà ơi=grandma;cá=con cá=fish;nhà=ngôi nhà=house;gà=con gà=hen;quạ=con quạ=crow;lá=chiếc lá=leaf
    e|xe=xe ô tô=van;mẹ=mẹ bế bé=mom;ve=con ve=cicada;nghe=bé nghe=listen
    ê|dế=con dế=cricket;ghế=cái ghế=chair;lê=quả lê=pear;khế=quả khế=starfruit
    i|bi=viên bi=marbles;đi=bé đi=walk;chỉ=cuộn chỉ=yarn;gì=cái gì thế=listen
    o|bò=con bò=cow;thỏ=con thỏ=rabbit;cỏ=bãi cỏ=grass;chó=con chó=dog;giỏ=cái giỏ=basket
    ô|tổ=tổ kiến=nest;cô=cô giáo=teacher;gỗ=khúc gỗ=log;ngô=bắp ngô=corn
    ơ|cờ=lá cờ=flag;nơ=cái nơ=bow;phở=bát phở=pho
    u|mũ=cái mũ=hat;nụ=nụ hoa=bud;thú=thú bông=teddy
    ư|thư=lá thư=letter;tư=số tư=four`) },
  { id: 'iyou', name: 'Đuôi i, y, o, u', pic: 'cat', rimes: T(`ai|tai=cái tai=ear;nai=con nai=deer
    oi|voi=con voi=elephant;còi=cái còi=whistle
    ôi|chổi=cái chổi=broom;đôi=đôi đũa=chopsticks
    ơi|bơi=bé tập bơi=swim;dơi=con dơi=bat
    ui|túi=cái túi=bag;núi=ngọn núi=mountain
    ưi|gửi=gửi thư=letter;ngửi=bé ngửi hoa=flower
    ay|tay=bàn tay=hand;giày=đôi giày=shoes
    ây|cây=cái cây=tree;mây=đám mây=cloud
    ao|sao=ngôi sao=star;áo=cái áo=shirt
    eo|mèo=con mèo=cat;kẹo=viên kẹo=candy
    au|rau=bó rau=greens;lau=lau nhà=mop
    âu|trâu=con trâu=buffalo;sâu=con sâu=caterpillar
    êu|lều=cái lều=tent
    iu|rìu=cái rìu=axe
    ưu|cừu=con cừu=sheep`) },
  { id: 'mp', name: 'Đuôi m, p', pic: 'shrimp', rimes: T(`am|cam=quả cam=orange
    ăm|tắm=bé tắm=bath
    âm|nấm=cây nấm=mushroom;ấm=ấm trà=teapot
    om|đóm=đom đóm=firefly
    ôm|tôm=con tôm=shrimp
    ơm|cơm=bát cơm=ricebowl
    em|kem=que kem=icecream
    êm|đêm=ban đêm=night
    im|chim=con chim=bird;kim=cái kim=needle
    um|chùm=chùm nho=grapes
    ap|tháp=ngọn tháp=tower;đạp=đạp xe=bike
    ăp|cặp=cặp sách=schoolbag;bắp=bắp ngô=corn
    âp|mập=cá mập=shark
    op|cọp=con cọp=tiger
    ôp|hộp=cái hộp=box
    ơp|lớp=lớp học=classroom
    ep|dép=đôi dép=sandals
    êp|bếp=bếp lửa=stove
    ip|nhíp=cái nhíp=tweezers
    up|chụp=chụp ảnh=camera;búp=búp sen=lotus`) },
  { id: 'nt', name: 'Đuôi n, t', pic: 'duck', rimes: T(`an|bàn=cái bàn=table;đàn=cây đàn=guitar
    ăn|rắn=con rắn=snake;khăn=cái khăn=towel
    ân|cân=cái cân=scale;quần=cái quần=pants;chân=bàn chân=foot
    on|con=gà con=chick;nón=cái nón=conicalhat
    ôn|chồn=con chồn=ferret
    ơn|lợn=con lợn=pig
    en|sen=hoa sen=lotus;đèn=cái đèn=lamp
    ên|nến=cây nến=candle
    in|pin=cục pin=battery
    un|giun=con giun=worm
    at|hát=bé hát=sing;hạt=hạt giống=seeds;quạt=cái quạt=fan
    ăt|mắt=đôi mắt=eye
    ât|mật=mật ong=honey
    ot|hót=chim hót=bird;ngọt=kẹo ngọt=candy
    ôt|cột=cột cờ=flag
    ơt|ớt=quả ớt=chili;vợt=cái vợt=racket
    et|vẹt=con vẹt=parrot
    êt|rết=con rết=centipede
    it|mít=quả mít=jackfruit;vịt=con vịt=duck;quýt=quả quýt=mandarin
    ut|bút=cái bút=pen
    ưt|mứt=lọ mứt=jam`) },
  { id: 'ngc', name: 'Đuôi ng, c, nh, ch', pic: 'bee', rimes: T(`ang|hang=hang kiến=tunnel;bảng=cái bảng=blackboard
    ăng|trăng=mặt trăng=moon;răng=hàm răng=teeth
    âng|vầng=vầng trăng=moon
    ong|ong=con ong=bee;bóng=quả bóng=ball
    ông|công=con công=peacock;sông=dòng sông=river
    ung|thùng=cái thùng=barrel;khủng=khủng long=dinosaur
    ưng|trứng=quả trứng=egg;gừng=củ gừng=ginger
    eng|xẻng=cái xẻng=shovel
    ac|lạc=củ lạc=peanut;nhạc=nốt nhạc=musicnote
    ăc|tắc=con tắc kè=gecko;mặc=mặc áo=shirt
    âc|gấc=quả gấc=gacfruit
    oc|sóc=con sóc=squirrel;cóc=con cóc=toad
    ôc|ốc=con ốc=snail;cốc=cái cốc=cup
    uc|cúc=hoa cúc=daisy
    ưc|mực=con mực=squid
    ec|éc=lợn kêu eng éc=pig
    anh|bánh=cái bánh=cake;chanh=quả chanh=lemon
    ênh|kênh=dòng kênh=river
    inh|kính=cái kính=glasses
    ach|sách=quyển sách=book
    êch|ếch=con ếch=frog
    ich|lịch=quyển lịch=calendar;xích=dây xích=chain`) },
  { id: 'doi', name: 'Âm đôi iê, uô, ươ', pic: 'ant', rimes: T(`ia|đĩa=cái đĩa=plate;mía=cây mía=sugarcane
    ua|cua=con cua=crab;rùa=con rùa=turtle
    ưa|ngựa=con ngựa=horse;mưa=trời mưa=rain;dưa=quả dưa hấu=watermelon
    iêu|diều=cánh diều=kite
    yêu|yêu=mẹ yêu bé=mom
    uôi|chuối=quả chuối=banana;muỗi=con muỗi=mosquito
    ươi|bưởi=quả bưởi=pomelo;lưới=cái lưới=net
    ươu|hươu=con hươu=deer
    iêm|tiêm=bác sĩ tiêm=syringe
    yêm|yếm=cái yếm=bib
    iên|kiến=con kiến=ant;biển=bãi biển=sea
    yên|yến=chim yến=swallow
    iêng|giếng=cái giếng=well;chiêng=cái chiêng=gong
    yêng|yểng=con yểng=myna
    iêp|thiếp=tấm thiếp=card
    iêt|viết=bé viết chữ=pen
    yêt|yết=niêm yết=blackboard
    iêc|xiếc=rạp xiếc=circustent
    uôm|buồm=thuyền buồm=sailboat
    uôn|chuồn=chuồn chuồn=dragonfly;cuộn=cuộn len=yarn
    uông|chuông=cái chuông=bell
    uôt|chuột=con chuột=mouse
    uôc|cuốc=cái cuốc=hoe
    ươm|bướm=con bướm=butterfly
    ươn|lươn=con lươn=eel;vườn=vườn rau=garden
    ương|gương=cái gương=mirror;giường=cái giường=bed
    ươp|mướp=quả mướp=luffa
    ươt|trượt=cầu trượt=slide
    ươc|thước=cái thước=ruler;lược=cái lược=comb`) },
  { id: 'dem', name: 'Có âm đệm o, u', pic: 'flower', rimes: T(`oa|hoa=bông hoa=flower;khoá=ổ khoá=lock
    oe|xoè=xoè ô=umbrella
    uê|huệ=hoa huệ=lily
    uy|thuỷ=tàu thuỷ=ship
    uơ|huơ=voi huơ vòi=elephant
    oai|khoai=củ khoai=sweetpotato
    oay|xoay=chong chóng xoay=pinwheel
    oao|ngoao=mèo kêu ngoao ngoao=cat
    oeo|ngoèo=đường ngoằn ngoèo=windingroad
    uây|khuấy=khuấy nước=cup
    uya|khuya=đêm khuya=night
    uyu|khuỷu=khuỷu tay=elbow
    oam|ngoạm=cá ngoạm mồi=fish
    oăm|hoắm=giếng sâu hoắm=well
    oan|đoàn=đoàn tàu=train;ngoan=bé ngoan=baby
    oăn|xoăn=tóc xoăn=curlyhair
    oen|nhoẻn=bé nhoẻn cười=baby
    uân|xuân=mùa xuân=peachblossom
    uyn|tuyn=màn tuyn=mosquitonet
    uyên|thuyền=con thuyền=boat;truyện=quyển truyện=book
    oang|choàng=khăn choàng=scarf
    oăng|hoẵng=con hoẵng=muntjac
    uâng|khuâng=bâng khuâng=
    oanh|khoanh=khoanh tròn=pen
    uênh|huênh=huênh hoang=frog
    uynh|huynh=phụ huynh=mom
    oap|oạp=sóng vỗ ì oạp=sea
    uyp|tuýp=tuýp kem đánh răng=toothpaste
    oat|hoạt=phim hoạt hình=tv
    oăt|thoắt=kiến đi thoăn thoắt=ant
    oet|khoét=chuột khoét lỗ=mouse
    uât|thuật=ảo thuật=tophat
    uyt|huýt=huýt sáo=musicnote
    uyêt|tuyết=bông tuyết=snowflake
    oac|khoác=áo khoác=jacket
    oăc|ngoặc=dấu ngoặc=blackboard
    oach|hoạch=thu hoạch ngô=corn
    uêch|tuếch=rỗng tuếch=box
    uych|huỵch=ngã đánh huỵch=log
    oong|xoong=cái xoong=pot
    ooc|moóc=xe rơ moóc=truck`) }
];
// Luật chính tả: [id, tiêu đề, giải thích đọc to, ví dụ đúng]
export const RULES = [
  { id: 'k', t: 'c hay k', say: 'Trước i, e, ê, y thì viết ca. Trước các chữ khác thì viết cờ.', show: 'Trước i, e, ê, y viết k. Trước các chữ khác viết c.', a: 'c', b: 'k', ex: ['cá', 'cua', 'cổ', 'kiến', 'kem', 'kể'] },
  { id: 'gh', t: 'g hay gh', say: 'Trước i, e, ê thì viết gờ kép. Trước các chữ khác thì viết gờ đơn.', show: 'Trước i, e, ê viết gh. Trước các chữ khác viết g.', a: 'g', b: 'gh', ex: ['gà', 'gỗ', 'gừng', 'ghế', 'ghi', 'ghé'] },
  { id: 'ngh', t: 'ng hay ngh', say: 'Trước i, e, ê thì viết ngờ kép. Trước các chữ khác thì viết ngờ đơn.', show: 'Trước i, e, ê viết ngh. Trước các chữ khác viết ng.', a: 'ng', b: 'ngh', ex: ['ngô', 'ngựa', 'ngủ', 'nghe', 'nghỉ', 'nghé'] },
  { id: 'q', t: 'q đi với u', say: 'Chữ cu luôn đi cùng chữ u, đọc là quờ.', show: 'Chữ q không bao giờ đứng một mình, luôn viết qu.', ex: ['quạ', 'quạt', 'quần', 'quýt'] },
  { id: 'ye', t: 'iê hay yê', say: 'Có âm đầu thì viết i ê, như kiến. Không có âm đầu thì viết y ê, như yến.', show: 'Có âm đầu viết iê (kiến). Không có âm đầu, hoặc sau u, viết yê (yến, thuyền).', a: 'iê', b: 'yê', ex: ['kiến', 'biển', 'diều', 'yến', 'yêu', 'thuyền'] },
  { id: 'doi', t: 'ia với iê, ua với uô, ưa với ươ', say: 'Không có âm cuối thì viết ia, ua, ưa. Có âm cuối thì viết iê, uô, ươ.', show: 'Không có âm cuối: ia, ua, ưa (mía, cua, ngựa). Có âm cuối: iê, uô, ươ (kiến, chuông, bướm).', ex: ['mía', 'kiến', 'cua', 'chuông', 'ngựa', 'bướm'] },
  { id: 'gi', t: 'gi gặp i', say: 'Gi gặp i thì chỉ viết một chữ i, như gì, giếng.', show: 'gi ghép với vần bắt đầu bằng i thì chỉ viết một chữ i: gì, giếng.', ex: ['gì', 'giếng', 'giỏ', 'giun'] },
  { id: 'stop', t: 'Đuôi p, t, c, ch', say: 'Tiếng có đuôi pờ, tờ, cờ, chờ chỉ mang dấu sắc hoặc dấu nặng.', show: 'Tiếng kết thúc bằng p, t, c, ch chỉ có dấu sắc hoặc dấu nặng.', ex: ['bếp', 'hạt', 'cốc', 'sách', 'vịt', 'lịch'] },
  { id: 'dau', t: 'Đặt dấu thanh', say: 'Dấu thanh đặt ở âm chính, như hoà, thuỷ, mía, biển.', show: 'Dấu thanh đặt ở âm chính: khoá, thuỷ, mía, biển, bưởi. Sách cũ có thể viết khóa, thủy.', ex: ['khoá', 'thuỷ', 'mía', 'biển', 'bưởi', 'ngựa'] },
  { id: 'cau', t: 'Viết một câu', say: 'Đầu câu viết hoa. Cuối câu kể có dấu chấm, cuối câu hỏi có dấu chấm hỏi. Tên riêng cũng viết hoa.', show: 'Đầu câu và tên riêng viết hoa. Câu kể kết thúc bằng dấu chấm, câu hỏi bằng dấu chấm hỏi.', ex: [] }
];
export const WORDS = STAGES.flatMap(s => s.rimes.flatMap(q => q.words));
