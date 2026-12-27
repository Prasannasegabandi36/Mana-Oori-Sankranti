// The words and choices of The Ninth Dot. Kept apart from the engine so a line
// can be changed without touching code. A line is [speaker, text]. A null
// speaker is the narrator. {ask} offers choices and records the flag it names.
const StoryScript = (() => {
  const chapters = [
    {name:'Before Dawn', preview:'Learn the family loop', hours:[4.7,5.2]},
    {name:'Bhogi', preview:'Fire and Bhogi Pallu', hours:[5.2,18.5], line:'The day for letting old things go.'},
    {name:'Sankranti', preview:'Laddus and kites', hours:[7,16.6], line:'The day the sun turns north, and everyone turns towards home.'},
    {name:'Kanuma', preview:'Calf and chariot', hours:[9,17.2], line:'The day for thanking whoever carried the weight.'},
    {name:'One Light', preview:'Six lamps and a reunion', hours:[19,20.5], line:'The last evening.'}
  ];
  // The big muggu. Raghu's dot sits next to Thatha's and outside the line.
  const circle = ['ammamma','amma','nanna','meera','tara','thatha','arjun',null,'raghu'];
  const names = ['Ammamma','Amma','Nanna','Meera','Tara','Thatha','Arjun','the empty dot','Raghu Thatha'];
  const flag = (name, value) => save => save.flags[name] === value;

  const arrival = [
    ['thatha','You came on the four o’clock bus? In the dark?'],
    ['tara','My last exam was yesterday, Thatha. I wasn’t going to miss Bhogi.'],
    ['thatha','Look at you. Last year you only came up to my elbow.'],
    ['tara','You said that last year too.'],
    ['thatha','Then it must be true. Come. Your grandmother has been up since three, pretending she isn’t waiting.']
  ];
  const doorstep = [
    ['ammamma','There you are! No, don’t hug me, I’m all flour.'],
    [null,'You hug her anyway. Now you’re both all flour.'],
    ['ammamma','Sit with me. Let’s draw a muggu on the doorstep before sunrise. One dot for each of us. Your Thatha, your Amma, me, you.'],
    ['ammamma','This line of rice flour is our house. It goes around every one of us and comes back to where it began.']
  ];
  const ninth = [
    ['ammamma','See? One line. You never lift your hand, and nobody is left outside.'],
    [null,'She lets you turn the pages of her muggu notebook. The last page is soft from being opened.'],
    {page:true},
    ['tara','Ammamma, you missed one. This dot is outside.'],
    ['ammamma','I didn’t miss it.'],
    ['tara','Then whose is it?'],
    ['ammamma','I draw it every year, dear. Ask me when the festival’s done. Go on, your Thatha is waiting for his firewood.']
  ];

  // Tasks open together within a chapter unless they name what they need.
  const tasks = [
    {id:'wood', chapter:1, who:'thatha', at:[330,232], goal:'Gather Bhogi firewood with Thatha', stop:0,
      before:[['thatha','The Bhogi fire has to be burning before the sun is properly up. I used to race your mother for the wood.'],
        ['tara','Did you ever beat her?'],
        ['thatha','Five bundles in twenty-five seconds. She was six. I’m only mentioning it.']],
      after:[[null,'Something under the last bundle isn’t firewood. It’s a kite spool, worn smooth. Two names are cut into the handle.'],
        ['tara','Seetayya and… Raghu. Thatha, who’s Raghu?'],
        ['thatha','Bhogi is for old, useless things. Put it in the fire.'],
        {ask:'What do you do with the spool?', flag:'spool', options:[
          {text:'Keep it', value:'kept', then:[[null,'You slip it behind your back. He sees you do it.'],['thatha','As you like. There’s no string on it anyway.']]},
          {text:'Put it in the fire', value:'burned', then:[[null,'It takes a long time to catch. Thatha watches until the second name is gone.'],['thatha','I thought that would feel better.']]}]},
        ['thatha','Come on, dear. Time for your oil bath and new clothes. The little ones next door have been ready since four!'],
        ['tara','Siri and Balu? I promised I’d help with their Bhogi Pallu. I’ll bring the petals.']]},
    {id:'rangoli', chapter:1, who:'amma', at:[590,206], goal:'Colour the doorstep with Amma', stop:1, needs:['wood'],
      before:[['amma','Your new skirt is lovely. Now, can you get through one muggu without turning it pink?'],
        ['tara','Meera’s bringing the colours. No promises!']],
      after:[{when:s => s.done.includes('wood'),lines:[['tara','Amma, do you know someone called Raghu?']]},
        {when:s => !s.done.includes('wood'),lines:[['tara','Amma, who used to help you with the muggu?']]},
        ['amma','Uncle Raghu. He used to carry me on his shoulders so I could see the kites.'],
        ['amma','One Sankranti he didn’t come. I was six. Nobody told me why, and after a while I stopped asking.']]},
    {id:'singer', chapter:1, who:'haridasu', at:[330,372], goal:'Welcome Haridasu with rice',
      before:[[null,'Anklets ring at the gate. Haridasu sings as he walks, balancing a pot for offerings on his head.'],
        ['tara','I used to run out with rice for him every morning in the month before Sankranti. I’m home in time for his Bhogi visit!'],
        {ask:'What will you offer?', flag:'gift', options:[
          {text:'Two handfuls of rice', value:'rice', then:[[null,'He bows. The grains patter into the pot, and his song carries on down the lane.']]},
          {text:'Rice and crunchy murukulu', value:'murukulu', then:[[null,'You offer rice, then share the snacks from your bus journey. He smiles and blesses you.']]}]},
        ['haridasu','Hari! May your home always have enough to share.'],
        ['tara','The ferry bell! He’ll sing on the other bank next. Who lives over there, all alone?']],
      after:[]},
    {id:'pallu', chapter:1, who:'siri', at:[728,344], goal:'Celebrate Bhogi Pallu with Siri and Balu',
      needs:['wood','singer','rangoli'], play:'pallu',
      before:[['siri','Tara! We’ve had our baths. See the little gold flowers on my new skirt?'],
        ['tara','Beautiful! Balu, save me a place. Amma and Ammamma are bringing the regi pallu. I picked those little fruits myself!'],
        ['siri','And Meera brought a whole basket of marigolds!']],
      after:[['siri','A petal landed right on Balu’s nose. Did you see?'],
        ['tara','I did. He went cross-eyed trying to look at it!'],
        ['siri','Tomorrow we’re making sweets at your house. Tell Thatha I want the first one.']]},

    {id:'echo', chapter:2, who:'amma', at:[590,206], goal:'Draw the Sankranti muggu with Amma', muggu:'echo',
      before:[['amma','New day, new muggu. This one is balanced. Touch one side and the far side answers.']],
      after:[['amma','That’s how it goes in a family. You change something here, and somebody over there feels it.']]},
    {id:'harvest', chapter:2, who:'nanna', at:[398,486], goal:'Bring in the rice with Nanna', stop:5,
      before:[['nanna','First cutting, and there’s rain coming over the bund. Quick hands! Gold ones only. The green ones still have growing to do.']],
      after:[['nanna','See that far half of the field? It was Raghu’s. He put it in your Thatha’s name the week he left.'],
        ['nanna','Your Thatha has never sold one grain from it. He sends it across the stream each year, with no name on the sack.'],
        ['nanna','He thinks we don’t know.']]},
    {id:'pongal', chapter:2, who:'ammamma', at:[905,552], goal:'Cook sweet pongal with Ammamma', stop:3,
      before:[['ammamma','New rice, new pot. We let it boil over on purpose. Today, too much is exactly the right amount.']],
      after:[[null,'At the bottom of the rice tin, your fingers touch paper.'],
        ['ammamma','Ah. Raghu wrote that the year he left. Your Thatha wouldn’t open it. So I put it where I’d see it every day.'],
        ['tara','For forty years?'],
        ['ammamma','Forty harvests. I keep thinking somebody younger should decide.'],
        {ask:'Where should the letter go?', flag:'letter', options:[
          {text:'Give it to Thatha', value:'thatha', then:[[null,'You leave it under his folded turban. He says nothing. He doesn’t throw it away, either.']]},
          {text:'Carry it back to Raghu', value:'raghu', then:[[null,'You tuck it into your waistband. It weighs nothing, and you feel it all day.']]}]}]},
    {id:'sweets', chapter:2, who:'balu', at:[745,530], goal:'Make laddus with the family', play:'sweets',
      before:[['balu','I can smell the ghee all the way from my house! Can I come too?'],
        ['tara','Of course. Everyone gets a job. You and Siri can bring the banana leaves.'],
        ['balu','I can help taste them too. The laddus, I mean.']],
      after:[['tara','Ammamma made an extra batch. You take this packet home for Siri.'],
        ['balu','Thatha wrapped up one more. He said it’s for the man across the stream.']]},
    {id:'kites', chapter:2, who:'arjun', at:[842,226], goal:'Fly the notebook kite with Arjun', stop:2, then:'sky',
      before:[['arjun','Finally! I’ve been holding your string since breakfast.'],
        ['arjun','My maths test is on the left wing. If we lose it, nobody cries.']],
      between:[['arjun','Wait. Who’s that? Over the stream. That’s not one of ours.']],
      after:[{when:flag('kite','spared'), lines:[
          ['arjun','You had him! Why didn’t you pull?'],['tara','He wasn’t fighting. He was flying with me.'],
          [null,'Thatha has stopped halfway up the hill. He’s looking at the sky, not at you.'],
          ['thatha','Tail low, and a dip at the end. Only one person ever flew like that.'],
          ['thatha','I cut his kite once, with the whole village watching. He’d made it from the last of his mother’s sari. And I laughed.']]},
        {when:flag('kite','cut'), lines:[
          ['arjun','Kata! Did you see that? You were…'],[null,'The hill is cheering. Thatha isn’t.'],
          ['thatha','I laughed too, that day.'],
          ['thatha','He’d made his kite from the last of his mother’s sari. I cut it with the whole village watching.'],
          [null,'At dusk you find the white kite in the reeds. Arjun brings glue. You both stay up late.']]}]},

    {id:'calf', chapter:3, who:'meera', at:[600,640], goal:'Find Chinni the calf with Meera', stop:4,
      before:[['meera','Tara! Chinni slipped her rope again. She followed my garland to the pond, and now she’s sulking.']],
      after:[['meera','Remember this pond? We swore we’d never go home without each other. We were what, seven?'],
        ['tara','You cried when I left for the city.'],['meera','You cried. I had dust in my eye.'],
        ['meera','Don’t turn into someone who used to be my friend, okay?'],
        {ask:'What do you tell Meera?', flag:'promise', options:[
          {text:'“I’ll call every Sunday.”', value:'sunday', then:[['meera','Sunday. I’m telling Chinni, so now there’s a witness.']]},
          {text:'“Come and stay with me.”', value:'visit', then:[['meera','In the city? With the lifts and everything? …Can Chinni come?']]}]}]},
    {id:'bull', chapter:3, who:'balu', at:[692,354], goal:'Dance with Gangireddu', play:'dance', size:104,
      before:[['balu','Tara! Listen to the bells on Gangireddu. I’ve been learning the steps all morning.'],
        ['tara','Let me try. Dum for his feet, jhal for his bells.']],
      after:[['balu','He bowed! And then he turned and looked at the stream. You saw it too, no?']]},
    {id:'ratham', chapter:3, who:'ammamma', at:[905,552], goal:'Draw the chariot muggu with Ammamma', muggu:'ratham',
      before:[['ammamma','On Kanuma our street draws a ratham muggu. See the wheels and the flag? We draw a flour rope right to the next doorstep.'],
        ['tara','I’ll join the loops inside. Siri can draw the rope to Meera’s house.']],
      after:[['tara','Where does the rope stop?'],['ammamma','At the water.'],['ammamma','Nobody ever said it had to.']]},
    {id:'stream', chapter:3, who:'raghu', place:true, at:[205,336], goal:'Go down to the stream', needs:['calf','bull','ratham'], before:[], after:[]}
  ];

  const stream = [
    ['raghu','You’re the girl with the pink kite.'],
    {when:flag('kite','spared'), lines:[['raghu','You had my string yesterday. I felt it. And you let go.']]},
    {when:flag('kite','cut'), lines:[['tara','I brought yours back. Arjun glued it. It’s… mostly glue now.'],['raghu','Good. Old things fly better with a patch.']]},
    ['tara','I’m Tara. Seetayya’s granddaughter.'],
    ['raghu','I know whose you are. You stand just like him when you’re about to say something difficult.'],
    {when:flag('spool','kept'), lines:[[null,'You hold out the spool. He turns it over twice before he finds the names.'],['raghu','That’s my knife work. His is the crooked one. Keep it safe, child. A spool needs two people.']]},
    {when:flag('spool','burned'), lines:[['raghu','There was a spool. Did he keep it?'],['tara','It went into the Bhogi fire.'],['raghu','Hm. It was good wood. It would have burned well.']]},
    {when:flag('letter','raghu'), lines:[[null,'You give him the letter. He smells it and almost smiles.'],['raghu','Forty years in a rice tin. It only says one thing. “The kite didn’t matter.”']]},
    {when:flag('letter','thatha'), lines:[['tara','He has your letter now. He hasn’t thrown it away.'],['raghu','Then he knows what it says. “The kite didn’t matter.” Four words. They took me a week.']]},
    {ask:'What do you say to him?', flag:'word', options:[
      {text:'“Thatha misses you.”', value:'misses', then:[['raghu','Did he tell you that?'],['tara','No.'],['raghu','Good. You don’t lie. He’d never say it.']]},
      {text:'“You have a dot in our muggu.”', value:'dot', then:[['raghu','Outside the line?'],['tara','Outside the line. Ammamma draws it every year.'],['raghu','…Every year?']]},
      {text:'“Amma says you carried her to see the kites.”', value:'amma', then:[['raghu','Little Lakshmi! She steered me by the hair.']]}]},
    ['raghu','My eyes are no good after dark, and that landing has stones like teeth.'],
    ['raghu','If there were a light on your side tonight, a proper one, I might remember the way.'],
    ['tara','There’ll be a light.']
  ];
  const evening = [
    ['nanna','String lights, speakers, everything’s ready. Even the electricity is behaving.']
  ];
  const blackout = [
    ['arjun','Current poyindi! The power’s gone!'],
    [null,'Every window in the village goes black. So does the stream.'],
    ['tara','He won’t be able to see the landing.'],
    ['thatha','Who won’t?'],
    ['tara','Raghu Thatha. He said he’d come, if there was a light.'],
    [null,'Nobody says anything. It’s the first time Thatha has heard someone say that Raghu might come home.'],
    ['ammamma','There’s one diya lit in my kitchen. Take it to every door. When the wind blows, stop and cup your hands.']
  ];
  const gathering = [
    ['ammamma','Now draw it big enough to see from the water. Everyone, bring your lamp and stand on your dot.']
  ];
  const gate = [
    ['ammamma','There. One line, and all of us inside it.'],
    [null,'The ninth dot sits in the corner, outside, where it has sat for forty years.'],
    ['thatha','Tara. The gate beside mine. Open it.'],
    ['ammamma','If he comes in, the old line won’t hold. You’ll have to change it.'],
    ['thatha','Then change it.']
  ];
  const crossing = [
    [null,'From the water, it looks as if a star has come down in the courtyard.'],
    ['raghu','Seetayya! Do you still laugh too loudly?'],
    ['thatha','Not for some time now.'],
    {when:flag('letter','thatha'), lines:[['thatha','I read it this morning. All four words.'],['raghu','You always were a slow reader.']]},
    {when:flag('letter','raghu'), lines:[['raghu','Your wife returned my post. Here. Read it yourself this time.'],['thatha','“The kite didn’t matter.” …It did, Raghu. It was your mother’s.']]},
    ['thatha','I should have crossed this water that same night. I’m sorry.'],
    {when:flag('spool','kept'), lines:[[null,'You hold out the spool, and four old hands reach for it.'],['raghu','Who holds, and who flies?'],['thatha','You fly. I’ll hold. It’s my turn.']]},
    {when:flag('spool','burned'), lines:[['thatha','I had our spool put in the fire.'],['raghu','Then carve another. Put the girl’s name on it too.']]},
    {hug:true},
    [null,'They stand there, two old men who don’t know what to do with their arms. Then they do.'],
    ['ammamma','The pongal is getting cold. You can cry after you eat.']
  ];
  const last = [
    ['raghu','I count nine dots, and eight of us. Who’s that one for?'],
    ['ammamma','That one? That’s for whoever comes to the door next.'],
    [null,'She looks up from the muggu, straight at you.'],
    ['ammamma','Well, don’t stand outside. Come in, come in.']
  ];

  const finds = [
    {id:'gobbemma', chapter:1, at:[640,262], name:'Gobbemma', text:'Small mounds of cow dung set in the middle of the muggu and crowned with pumpkin flowers. Girls sing and circle them through the festival month.'},
    {id:'regi', chapter:1, at:[205,250], name:'Regi pallu', text:'On Bhogi, elders shower children with these little jujubes, petals, coins and sugarcane as a blessing. Many families gather in the evening.'},
    {id:'dolls', chapter:1, at:[528,236], name:'Bommala koluvu', text:'Festival dolls arranged on steps. Amma’s oldest one is a wooden ferryman. She never said who gave it to her.'},
    {id:'cane', chapter:2, at:[470,330], name:'Sugarcane', text:'Tall canes are tied beside the pongal pot. Arjun and Tara once ate the entire decoration before the pot had boiled.'},
    {id:'thread', chapter:2, at:[735,190], name:'Cotton kite string', text:'Plain cotton. Arjun won’t fly glass-coated manja, because the evening birds share this sky.'},
    {id:'ariselu', chapter:2, at:[1040,588], name:'Ariselu', text:'New rice flour and jaggery, fried and pressed flat with sesame. Ammamma says the shape of the first one tells you what kind of year it will be. It’s always round.'},
    {id:'bell', chapter:3, at:[842,668], name:'Kanuma bell', text:'On Kanuma the cattle are bathed, their horns are painted, and they rest. Today the farm works for them.'},
    {id:'stone', chapter:3, at:[868,582], name:'Tirugali', text:'A hand mill with two handles. It can be turned alone, but it was made for two people and a long conversation.'}
  ];
  const chatter = {
    1:{siri:'Balu wants to know if his new kurta has a pocket big enough for a laddu.', balu:'My new kurta has a secret pocket! Siri says everybody knows about it.', thatha:'Look at that fire. Your mother’s time was still better.', amma:'Careful with the hem of that skirt near the fire.', ammamma:'I’m resting my knees. Ask me about breakfast instead.', arjun:'I’m making us a kite. Don’t look! Fine, look. It’s mostly homework.', meera:'Chinni ate half my garland. The other half is for you.', nanna:'Rice is ready to cut. Tomorrow, if the rain gives us the morning.', haridasu:'May this house always have rice to share.'},
    2:{siri:'I brought a banana leaf for our laddus. Balu brought one twice as big.', balu:'My sister and I have a system. I hold the packet and she counts the sweets.', thatha:'When I was a boy, this hill was all kites. You couldn’t see the sky for paper.', amma:'I can smell the jaggery from here. Go, before Arjun gets to it.', ammamma:'Did you eat? You didn’t eat. Eat.', arjun:'Best kite day in years. The wind likes us.', meera:'I tied a flower to your string. For luck. And so I know which one’s yours.', nanna:'Sit a minute. Listen to how quiet a cut field is.'},
    3:{siri:'We followed the white flour rope all the way to the pond!', balu:'I can do the steps without watching now. Want to see?', thatha:'I heard the ferry bell last night. Must have been the wind.', amma:'Uncle Raghu had a song for every bump in the road. I still know all of them.', ammamma:'Your Thatha has polished those shoes twice today. He says he’s not going anywhere.', arjun:'Tonight’s the big one. Nanna borrowed a speaker the size of Chinni.', meera:'She’s asleep. If you wake her, she’s yours.', nanna:'The cattle rest today. I rest today. Your mother doesn’t believe in it.'}
  };
  // Tara answers each neighbour, even on visits without a quest.
  const replies = {
    1:{
      siri:'We could try it with a marigold first. Where is he?',
      balu:'Quick, hide this petal in there before Siri sees!',
      thatha:'Next year, let’s see if Amma can still beat me.',
      amma:'I’ll tuck it up. Can I help with the rice flour?',
      ammamma:'Only if you’ll tell me who ate my share of the ariselu.',
      arjun:'Then let’s see how high your maths marks can go.',
      meera:'I’ll wear it before Chinni comes back for seconds.',
      nanna:'I’ll meet you at the field first thing tomorrow.',
      haridasu:'And may we hear you at our gate again next year.'
    },
    2:{
      siri:'Balu always measures in second helpings.',
      balu:'And I count how many go missing on the way home.',
      thatha:'Then I’ll save a spot up there for your kite.',
      amma:'Race you to the kitchen!',
      ammamma:'I did. But there’s room for one more laddu.',
      arjun:'Let’s see if we can make our kite wave to the ferry.',
      meera:'A yellow one! I’ll tie the other to your braid.',
      nanna:'I can hear the bells on the other side of the stream.'
    },
    3:{
      siri:'Let’s draw a little flower where it meets the water.',
      balu:'Yes! Go slowly so I can follow you.',
      thatha:'I heard it too. I was still awake.',
      amma:'Sing me the one for the road home.',
      ammamma:'I’ll leave mine beside his, just in case.',
      arjun:'Then we’d better warn Chinni before the music starts.',
      meera:'I’ll tiptoe. You’ll have to keep the bells quiet.',
      nanna:'I’ll tell Amma I saw you practising.'
    }
  };
  const choices = {
    spool:{name:'The spool', kept:'You kept it. Two old men are flying with it.', burned:'It burned. Thatha is carving a new one, with three names.'},
    gift:{name:'Haridasu’s pot', rice:'Two hands of new rice.', murukulu:'Rice and murukulu from the bus.'},
    letter:{name:'The letter', thatha:'Thatha read it, forty years late.', raghu:'Raghu carried it back across himself.'},
    kite:{name:'The white kite', spared:'You loosened your string.', cut:'You cut it, and then you mended it.'},
    promise:{name:'Meera', sunday:'You’ll call every Sunday. Chinni is the witness.', visit:'She’s coming to the city, lifts and all.'},
    word:{name:'At the stream', misses:'You told Raghu the truth.', dot:'You told him about the dot.', amma:'You brought back an old laugh.'}
  };
  return {chapters, tasks, circle, names, arrival, doorstep, ninth, stream, evening, blackout, gathering, gate, crossing, last, finds, chatter, replies, choices};
})();
if (typeof module !== 'undefined') module.exports = StoryScript;
