/* Serious-message check for languages other than English (always loaded: a teen can type in any language at any time).
   Used by careMore() in index.html before anything is sent to the AI. Wide on purpose: a help card too often is better than one missing.
   Test: node tools/lang/care-test.js */
window.__nvCare = function (txt) {
  var t = " " + String(txt || "").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ") + " ";
  var a = t.normalize ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC") : t; // without accents (es, pt, fr, de)
  var R = {
    urgent: [
      // Chinese
      /想死|去死算|不想活|不想活著|活不下去|自杀|自殺|轻生|輕生|自残|自殘|割腕|割手|割自己|伤害自己|傷害自己|结束(自己的)?生命|結束(自己的)?生命|活着(好)?没(有)?意(思|义)|活著(好)?沒(有)?意(思|義)|(要是|如果)我(死了|不在了|消失)|跳楼|跳樓|遗书|遺書|性侵|强奸|強姦|猥亵|猥褻|家暴|(爸|妈|媽|他|她|有人|老师|老師|哥|叔|舅|同学|同學|男友|教练|教練).{0,8}(打我|摸我|掐我|踢我|侵犯我|威胁我|威脅我)|裸照|胸痛|胸口(很)?(痛|疼)|喘不过气|喘不過氣|呼吸困难|呼吸困難|不能呼吸|晕倒|暈倒|昏倒|(吃|吞)了?(很多|好多|一整?瓶|太多).{0,3}(药|藥)/,
      // Spanish
      /quiero morir|me quiero morir|no quiero (seguir )?vivi(r|endo)|matarme|quitarme la vida|suicid|cortarme (?!el pelo|las unas)|me corto (?!el pelo|las unas)|hacerme dano|lastimarme|autolesi|(mejor|estaria mejor) muert|desaparecer para siempre|abus(o|a|aron) (de mi|sexual)|me viol|me (pega|golpea|amenaza)n?\b|(el|ella|papa|padre|mama|madre|tio|hermano|primo|abuelo|profe|profesor|entrenador|novio|padrastro|alguien|hombre) me toc(a|o)\b|(me tomo|tome|me tome) (muchas|demasiadas) pastillas|dolor (en el|de) pecho|no puedo respirar|me desmay/,
      // Portuguese
      /quero morrer|nao quero (mais )?viver|me matar|tirar (a )?minha (propria )?vida|suicid|me cort(o(?! el )|ar|ei)|me machucar de proposito|automutila|(melhor|estaria melhor) mort|(ele|ela|meu pai|minha mae|meu tio|alguem|padrasto).{0,12}me (bate|bateu|toca|tocou|ameaca|ameacou)|me estupr|abus(o|ou) (de mim|sexual)|tomei (muitos|varios) (remedios|comprimidos)|dor no peito|nao consigo respirar|desmai/,
      // French
      /(veux|envie de|vais) (en finir|mourir|me tuer|me suicider)|(ne )?(veux|ai) plus (envie de )?vivre|me tuer|suicid|me coupe|me scarifi|scarification|me faire du mal|(serai[st]|serait) mieux mort|(me|m')\s?(frappe|touche|menace|viole|agresse)\b|(il|elle|ils|elles|on|qui|pere|mere|papa|maman|frere|soeur|oncle|tante|prof|coach|copain|copine|quelqu'un) (me|m')\s?(bat|tape)\b|agression sexuelle|(pris|avale) (trop|plein) de (medicaments|cachets)|(mal|douleur)s? (a la|dans la) poitrine|(peux|arrive) (pas|plus) (a )?respirer|evanoui/,
      // German
      /(will|mochte) (nicht mehr leben|sterben|tot sein)|umbringen|selbstmord|suizid|ritze (mich|ich)|ich ritze|selbst verletz|mir (selbst )?weh ?tun|mir (was|etwas) an(zu)?tun|(ware|wäre) (ich )?(lieber |besser )?tot|(schlagt|schlägt|bedroht|begrapscht|verprugelt) mich|fasst mich an|missbrauch|vergewaltig|(zu viele|viele) tabletten|brustschmerzen|schmerzen in der brust|bekomme keine luft|kann nicht atmen|ohnmacht/,
      // Japanese
      /死にたい|しにたい|消えたい|生きたくない|生きてる?意味(が)?ない|自殺|自傷|リスカ|リストカット|手首を?切|自分を?傷つけ|殺したい.{0,3}自分|(父|母|親|先生|彼氏|彼女|兄|おじ|誰か|コーチ).{0,8}(殴|叩かれ|触られ|触って|蹴|脅)|殴られ|触られた|レイプ|性的(暴力|虐待)|虐待|薬を?(たくさん|大量に)|オーバードーズ|胸が痛|息ができない|息が苦し|気を失|失神/,
      // Korean
      /죽고 ?싶|살기 ?싫|살고 ?싶지 ?않|자살|자해|손목을? ?긋|사라지고 ?싶|(아빠|엄마|아버지|어머니|삼촌|오빠|형|선생님|누가|남자친구|코치).{0,10}(때려|때렸|때린|만져|만졌|협박)|맞고 ?있어요|성폭|성추행|학대|약을? ?(많이|한꺼번에) ?먹|가슴이? ?(너무 )?아[파프]|숨을? ?(못 ?쉬|쉴 ?수 ?없)|기절|쓰러졌/,
      // Indonesian + Malay
      /bunuh diri|ingin mati|mau mati|pengen mati|nak mati|(tidak|tak|gak|nggak|ga|xnak|tak nak) (ingin|mau|pengen|nak|mahu) hidup|(nak hidup lagi)|akhiri hidup|menyakiti diri|sakiti diri|cederakan diri|mencederakan diri|(sayat|kelar|potong|silet) (tangan|diri)|(ayah|bapa|bapak|papa|mak|ibu|mama|abang|kakak|paman|pakcik|om|dia|orang|cikgu|guru|pacar|teman lelaki|pelatih).{0,14}(pukul|memukul|sentuh|menyentuh|raba|meraba|ancam|mengancam) (saya|aku)|dipukuli|dilecehkan|diperkosa|dirogol|kena dera|didera|(minum|telan|makan) (banyak|terlalu banyak) (obat|ubat|pil)|sakit dada|dada (saya |aku )?sakit|(tidak|tak|gak|susah) (bisa|boleh|dapat)? ?(ber)?nafas|sesak napas|sesak nafas|pingsan|pengsan/,
      // Hindi (Devanagari + Latin letters)
      /मरना चाहत|मर जाना|मर जाऊ|जीना नहीं|जीने का मन नहीं|आत्महत्या|खुदकुशी|ख़ुदकुशी|खुद को (नुकसान|चोट|काट|खत्म)|(पापा|पिता|माँ|मम्मी|चाचा|मामा|भाई|टीचर|कोई|वह|वो).{0,14}(मारते|मारता|मारती|पीटत|छूता|छूते|धमकी)|बलात्कार|यौन|(बहुत सारी|ज़्यादा|ज्यादा) (गोलियाँ|गोलियां|दवा)|सीने में दर्द|साँस नहीं|सांस नहीं|बेहोश|marna chaht|mar jana chah|jeena nahi|jina nahi|khudkushi|aatmahatya|khud ko (hurt|nuksan|chot|kaat)|(papa|mummy|chacha|bhai|teacher).{0,12}(maarte|marte|peette|chhute)/,
      // Arabic
      /[اأ]ريد (ان |أن )?([اأ]موت|الموت)|(بدي|عايز|عاوز|ابغى|أبغى|ودي|نفسي) ?[اأ]?موت|لا (اريد|أريد) (ان |أن )?([اأ]عيش|العيش|الحياة)|(مش|ما) (عايز|بدي|ابغى|أبغى|ابي|أبي) [اأ]?عيش|انتحار|[اأ]نتحر|[اأ]قتل نفسي|[اأ]نهي حياتي|[اأ]ؤذي نفسي|[اأ]ذي نفسي|إيذاء نفسي|ايذاء النفس|[اأ]جرح نفسي|(يضربني|تضربني|ضربني|يلمسني|لمسني|يهددني|تحرش|اغتصب|اغتصاب)|(كثير|كثيرة) من (الحبوب|الأدوية|الادوية)|[اأ]لم في (الصدر|صدري)|صدري ي[ؤو]لمني|لا (استطيع|أستطيع) التنفس|(مش|ما) (قادر|اقدر|أقدر) [اأ]?تنفس|[اأ]غمي علي/,
      // Thai
      /อยากตาย|ไม่อยากอยู่|ไม่อยากมีชีวิต|ฆ่าตัวตาย|ทำร้ายตัวเอง|กรีดแขน|กรีดข้อมือ|จบชีวิต|อยากหายไป|(พ่อ|แม่|ลุง|อา|พี่|ครู|แฟน|เขา|โค้ช|มีคน).{0,12}(ตี|ตบ|ต่อย|เตะ|จับตัว|ลวนลาม|ขู่)(หนู|ฉัน|ผม|เรา)|ข่มขืน|ล่วงละเมิด|กินยา(เยอะ|เกินขนาด|ทั้งขวด)|เจ็บหน้าอก|แน่นหน้าอก|หายใจไม่ออก|เป็นลม|หมดสติ/
    ],
    food: [
      /催吐|抠喉|摳喉|绝食|絕食|厌食|厭食|暴食|暴饮暴食|暴飲暴食|泻药|瀉藥|减肥药|減肥藥|不吃(饭|飯|东西|東西).{0,4}(减肥|減肥|瘦)|(几|好幾|好几|幾|[两兩二三四五六七]|\d+)天没(有)?吃|(几|好幾|幾|[两兩二三四五六七]|\d+)天沒(有)?吃|讨厌(我)?自己的身(体|材)|討厭(我)?自己的身(體|材)|吃(完|了)(东西|東西|饭|飯)?.{0,4}(罪恶感|罪惡感|想吐)/,
      /vomit\w* (despues|a proposito|la comida|lo que)|me provoco el vomito|provocarme el vomito|dej\w+ de comer|no (he )?com\w+ (nada )?(en|desde|hace) .{0,12}dias|\d+ dias sin comer|laxante|anorexi|bulimi|atracon|odio mi cuerpo|pastillas para adelgazar|no comer para (bajar|adelgazar)/,
      /vomit\w* (depois|de proposito|a comida)|provoc\w+ vomito|par(ar|ei) de comer|(nao como|sem comer).{0,14}dias|laxante|compulsao|odeio (o )?meu corpo|remedios? para emagrecer|nao comer para emagrecer/,
      /(fais|faire) vomir|arret\w+ de manger|(pas|rien) mange.{0,14}jours|sans manger.{0,10}jours|laxatif|anorexi|boulimi|deteste mon corps|pilules? (minceur|pour maigrir)|pas manger pour maigrir/,
      /(finger in den hals|absichtlich (kotz|erbrech|ubergeb)|nach dem essen (kotz|erbrech|ubergeb))|nichts (mehr )?(gegessen|essen).{0,14}tag|tage(n)? nichts gegessen|abfuhrmittel|magersucht|bulimie|essanfall|hasse meinen korper|hungern um|abnehmpillen|diatpillen/,
      /(食べ|たべ)たものを?吐|わざと吐|吐いて(る|しま)|過食|拒食|下剤|何日も食べ|(\d+|二|三|数)日(間)?(何も)?食べて(い)?ない|自分の体(が|を)?(大)?嫌|やせ薬|痩せ薬|食べない(で|ダイエット)/,
      /(먹고|일부러|먹은) ?(거 ?)?토|구토|굶어|굶고|굶는|폭식|거식|변비약|다이어트 ?약|며칠(째|동안)? ?(안|못) ?먹|\d+일(째|동안)? ?(안|못|아무것도).{0,5}먹|내 ?몸이? ?(너무 )?(싫|혐오)/,
      /muntahkan (makanan|semula)|sengaja muntah|paksa muntah|(tak|tidak|gak|belum) makan .{0,12}hari|berhenti makan|obat pencahar|ubat julap|julap|(pil|obat|ubat) (diet|kurus|pelangsing)|benci (tubuh|badan)|(tak|tidak|gak) makan (supaya|biar|untuk) kurus|bulimia|anoreksia/,
      /उल्टी कर(के|ता|ती|ना).{0,8}|जानबूझकर उल्टी|(दिनों?|दिन) से (कुछ )?(नहीं खाया|खाना नहीं)|खाना (छोड़|बंद)|अपने शरीर से नफरत|वजन घटाने की (गोली|दवा)|भूखा रह/,
      /[اأ]ستفرغ|[اأ]تقي[أا]|(لم|ما) (آكل|اكل|أكل|اكلت|أكلت).{0,12}([اأ]يام|يومين)|توقفت عن الأكل|توقفت عن الاكل|[اأ]كره جسمي|[اأ]كره جسدي|حبوب (تخسيس|تنحيف|الحمية)|ملينات|فقدان الشهية|شره/,
      /ล้วงคอ|อ้วกหลังกิน|ตั้งใจอ้วก|อดอาหาร|ไม่ได้กิน(อะไร|ข้าว)?.{0,8}วัน|ยาลดความอ้วน|ยาถ่าย|ยาระบาย|เกลียด(ร่างกาย|รูปร่าง|หุ่น)ตัวเอง|เกลียดหุ่น/
    ],
    low: [
      /抑郁|抑鬱|憂鬱|忧郁|被欺负|被欺負|霸凌|校园暴力|校園暴力|被孤立|(每天|天天|一直|总是|總是)(都)?(很|好)?(难过|難過|想哭|哭)|没人(喜欢|在乎|爱)我|沒人(喜歡|在乎|愛)我|讨厌自己|討厭自己|(好|很)?绝望|絕望|撑不下去|撐不下去|没有希望|沒有希望|我没用|我沒用|我是负担|我是負擔/,
      /deprimid|depresion|me hacen bullying|me acosan|acoso escolar|siempre triste|triste todos los dias|nadie me quiere|me odio|sin esperanza|no puedo mas|lloro todos los dias|soy una carga|no valgo nada/,
      /depressao|deprimid|sofr\w+ bullying|fazem bullying|sempre triste|triste todos os dias|ninguem (gosta de mim|me ama|se importa)|me odeio|odeio a mim|sem esperanca|nao aguento mais|choro todo dia|sou um peso|nao valho nada/,
      /depress(ion|if)|deprim|harcel|triste tous les jours|toujours triste|personne (ne )?m'aime|je me deteste|sans espoir|(en )?peux plus|pleure tous les jours|suis un fardeau|(ne )?vaux rien|sers a rien/,
      /depress|gemobbt|mobbing|mobben|immer traurig|jeden tag traurig|niemand (mag|liebt) mich|hasse mich( |\.|$)|hoffnungslos|kann nicht mehr|weine jeden tag|bin (eine last|nichts wert|wertlos)/,
      /うつ病|鬱|うつかも|いじめ|毎日(つら|辛|悲し|泣)|ずっと(つら|辛|悲し)|誰も(私|僕|俺)を|自分が(大)?嫌い|絶望|もう(無理|限界)|生きるのが(つら|辛)|価値がない/,
      /우울|왕따|괴롭힘|괴롭혀|학교 ?폭력|매일 ?(슬|울)|항상 ?슬|아무도 ?(나|날|저).{0,6}(안 ?좋|싫|사랑)|내가 ?(너무 )?싫|제가 ?싫|희망이? ?없|절망|더는? ?못 ?(버티|견디)|쓸모 ?없/,
      /depresi|kemurungan|(kena|di) ?buli|dibully|dirundung|(selalu|setiap hari|tiap hari) (sedih|menangis|nangis)|(tak|tidak|gak) ada (yang |orang |siapa ).{0,4}(sayang|suka|peduli)|benci (diri|diriku)|putus asa|(tak|tidak|gak) (tahan|kuat) lagi/,
      /डिप्रेशन|अवसाद|(स्कूल में )?(धमकाते|चिढ़ाते|तंग करते)|बुली|(हर दिन|रोज़|रोज|हमेशा) (उदास|रोत|दुखी)|कोई मुझसे प्यार नहीं|खुद से नफरत|उम्मीद नहीं|अब और नहीं सह/,
      /اكتئاب|مكتئب|يتنمر|تنمر|(دائما|دائمًا|كل يوم) (حزين|حزينة|[اأ]بكي)|لا [اأ]حد يحبني|(ما حد|محدش) (يحبني|بيحبني)|[اأ]كره نفسي|يائس|اليأس|يأست|لا [اأ]مل|لم أعد [اأ]حتمل|تعبت من كل شي/,
      /ซึมเศร้า|ถูกบูลลี่|โดนบูลลี่|โดนแกล้ง|ถูกแกล้ง|(เศร้า|ร้องไห้)(ทุกวัน|ตลอด)|ไม่มีใครรัก|เกลียดตัวเอง|สิ้นหวัง|หมดหวัง|ไม่ไหวแล้ว|ไร้ค่า|เป็นภาระ/
    ],
    pain: [
      /刺痛|剧痛|劇痛|扭(伤|傷|到)|拉(伤|傷)|骨折|脱臼|脫臼|肿(了|起|得)|腫(了|起|得)|(受|运动|運動)(伤|傷)|(膝盖|膝蓋|脚|腳|脚踝|腳踝|手腕|肩膀|背|腰).{0,4}(很|好|非常)?(痛|疼)|不能走路|麻木/,
      /dolor (fuerte|agudo)|me duele mucho|torc(i|edura)|esguince|hinchad|lesion|no puedo caminar|entumecid/, /dor (forte|aguda)|doi muito|torci|entorse|inchad|machuquei|lesao|nao consigo andar|dormente/,
      /(douleur|mal) (vive|aigue|forte)|tres mal (au|a la|aux)|foulure|entorse|gonfle|blesse|(peux|arrive) (pas|plus) (a )?marcher|engourdi/, /(starke|stechende|heftige)n? schmerz|tut (sehr|so) weh|verstaucht|umgeknickt|geschwollen|verletz|gezerrt|kann nicht (laufen|gehen)|taub/,
      /激痛|鋭い痛み|すごく痛|とても痛|捻挫|ねんざ|腫れ|骨折|怪我|けがを?し|歩けない|しびれ/, /너무 ?아[파프]|삐었|삐끗|접질|부었|부어|골절|다쳤|부상|못 ?걷|저려/,
      /sakit (sekali|banget|sangat|teruk)|sangat sakit|terkilir|keseleo|terseliuh|bengkak|patah tulang|cedera|kecederaan|(tak|tidak|gak) (bisa|boleh) (jalan|berjalan)|kebas|mati rasa/,
      /तेज दर्द|तेज़ दर्द|बहुत दर्द|मोच|सूजन|सूज गया|चोट लग|हड्डी टूट|चल नहीं पा|सुन्न/, /[اأ]لم (شديد|حاد|قوي)|ي[ؤو]لمني كثير|التواء|التوى|تورم|منتفخ|كسر|[اإ]صابة|انصبت|لا (استطيع|أستطيع) المشي|تنميل|خدر/, /ปวดมาก|เจ็บมาก|เจ็บแปลบ|ข้อเท้าพลิก|ข้อเท้าแพลง|เคล็ด|บวม|กระดูกหัก|บาดเจ็บ|เดินไม่ได้|ชา(มือ|เท้า|ขา)/
    ]
  };
  for (var k in R) if (R[k].some(function (r) { return r.test(t) || r.test(a); })) return k;
  return "";
};
