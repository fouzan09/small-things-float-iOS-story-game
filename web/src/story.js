// The script and the look of each chapter. Edit the words here; nothing else needs to change.
export const DEDICATION='For my nephew, Harzan.';
export const CREATOR='Fouzan',STUDIO='Fouzan Productions';
// The opening credits: [small line, big line, where on screen]
export const OPENING=[['','Fouzan Productions','mid'],['Fouzan Productions presents','A story in five seas','left'],['starring','One paper boat','right'],['with','Every light you leave behind','left'],['and','The weather','right'],['created by','Fouzan','left']];
export const PROLOGUE=[[1.5,4.2,'My grandad lives across the water.'],[6.2,4.4,'Every night, his light comes in through my window.'],[11,3.6,'It’s how he says goodnight.'],[18.6,3.2,'Tonight, it didn’t come.'],[23,4.4,'So I took one of his letters and folded it, the way he taught me.'],[28,3.8,'I lit the last match in the house.'],[32.6,4.6,'“Small things float,” he always said. “You’d be surprised how far.”']];
export const CH=[
{name:'The Harbour',len:640,speed:10.5,drain:2,dens:.8,kit:'harbour',wave:.62,
 say:[[.03,'He knew every boat by its bell.'],[.42,'He taught me north from a biscuit tin and a needle.'],[.72,'He knew everything, once.']],end:'Then he started losing small things.',
 letters:['Dear you. A boat is only a bit of paper that has made up its mind.','Dear you. The trick is the second fold. Everybody rushes the second fold.','Dear you. I’ve put the tide times on the back, in case you visit.'],
 sun:[-.34,.115,-1],sunC:[5.6,2.7,1.15],zen:[.09,.17,.36],hor:[1.15,.52,.26],low:[.10,.09,.12],halo:[2.2,.95,.34],cl:[1.25,.62,.42],cd:[.2,.17,.27],cover:.56,seed:3,disc:[26,13,5],discR:.9995,env:.85,
 fog:[.62,.33,.25],fogS:[1.7,.8,.34],fogD:.0032,deep:[.006,.03,.05],scat:[.05,.22,.2],shaft:1,vol:1,exp:.82,grade:{lift:[.012,.006,.03],gain:[1.03,.99,.93],gam:[1.02,1,1.03],sat:1.12,con:1.12},ridge:[2,52,[.16,.13,.17]],lh:470,motes:'gold',birds:1},
{name:'The Drowned Street',len:700,speed:11,drain:2.4,dens:.95,kit:'town',wave:.3,
 say:[[.03,'First his glasses. Then the word for spoon.'],[.3,'Then whole streets went under.'],[.64,'We walked here once. He bought me chips.']],end:'He never lost the stories, though.',
 letters:['Dear you. Went to the shop, came home with nothing. Lovely walk, mind.','Dear you. I’ve labelled the cupboards. CUPS. PLATES. It’s like living in a museum about me.','Dear you. Somebody has moved the church.'],
 sun:[.3,.42,-1],sunC:[2.1,2.5,2.35],zen:[.05,.13,.17],hor:[.3,.46,.46],low:[.05,.09,.1],halo:[.75,.95,.85],cl:[.5,.64,.62],cd:[.08,.14,.17],cover:.7,seed:12,disc:[7,8.5,8],discR:.99945,env:.8,
 fog:[.17,.29,.31],fogS:[.62,.8,.74],fogD:.0105,deep:[.005,.03,.035],scat:[.03,.17,.15],shaft:3.4,vol:1.1,exp:.68,grade:{lift:[0,.012,.02],gain:[.97,1.0,.96],gam:[.98,1.02,1.02],sat:1,con:1.14},lh:330,motes:'pale'},
{name:'The Whale Road',len:780,speed:12,drain:2.6,dens:1,kit:'ice',wave:.55,
 say:[[.03,'He told me a whale followed him home once.'],[.2,'Nobody believed him.'],[.47,'Oh.'],[.6,'I should have believed him.']],end:'Then one night he rang, and asked who I was.',
 letters:['Dear you. She came alongside and looked at me. I have never felt so looked at.','Dear you. They all sing the same song for years. Then one changes a note, and they all do.','Dear you. I think I tell you this one a lot. I like this one.'],
 sun:[-.45,.5,-.75],sunC:[.5,.75,1.2],zen:[.005,.013,.04],hor:[.03,.09,.14],low:[.01,.02,.04],halo:[.2,.3,.5],cl:[.1,.16,.24],cd:[.015,.025,.05],cover:.34,seed:21,stars:1,aurora:1.25,disc:[7,8,10],discR:.99975,env:1.05,
 fog:[.035,.09,.14],fogS:[.12,.2,.3],fogD:.0042,deep:[.003,.015,.035],scat:[.02,.13,.2],shaft:.9,vol:1,exp:1.45,grade:{lift:[.006,.01,.03],gain:[.96,1,1.04],gam:[1,1.02,1.05],sat:1.12,con:1.05},ridge:[7,95,[.4,.5,.62]],lh:360,motes:'snow',jelly:1},
{name:'The Weather',len:820,speed:14.5,drain:3.3,dens:1.15,kit:'storm',wave:1.75,
 say:[[.03,'I told him my name.'],[.17,'He said, “That’s a good name.”'],[.46,'I said, “You gave it to me.”'],[.66,'I don’t think he heard. The line was bad.']],end:'',
 letters:['Dear               . I will think of it in a minute.','The stairs go up. I know that much. There’s something at the top wants doing.','If I forget, it isn’t you that’s gone. It’s only the weather.'],
 sun:[.25,.55,-.8],sunC:[.5,.62,.78],zen:[.035,.05,.07],hor:[.12,.16,.19],low:[.02,.03,.04],halo:[.1,.13,.16],cl:[.17,.21,.25],cd:[.018,.024,.034],cover:.95,seed:33,env:1.1,
 fog:[.065,.095,.12],fogS:[.12,.16,.19],fogD:.0088,deep:[.004,.016,.022],scat:[.018,.07,.1],shaft:.7,vol:1,exp:1.35,grade:{lift:[.004,.01,.018],gain:[.98,1,1],gam:[1,1.01,1.02],sat:.86,con:1.12},lh:320,rain:1,motes:null},
{name:'The Still',len:380,speed:9,drain:0,dens:0,kit:'still',wave:.1,
 say:[[.06,'Every light I’d left behind me had followed.'],[.36,'I had thought I was the one carrying it.'],[.68,'Nearly there, Grandad.']],end:'',
 letters:['Dear you.','Dear you.','Dear you.'],
 sun:[.5,.32,-.8],sunC:[.65,.75,1.25],zen:[.004,.010,.036],hor:[.045,.085,.17],low:[.006,.012,.03],halo:[.16,.2,.32],cl:[.06,.085,.15],cd:[.010,.016,.04],cover:.27,seed:44,stars:1.5,disc:[8,8,10],discR:.99975,env:1.15,
 fog:[.028,.052,.105],fogS:[.09,.12,.2],fogD:.0024,deep:[.004,.007,.026],scat:[.03,.06,.12],shaft:.6,vol:1,exp:1.4,grade:{lift:[.004,.008,.024],gain:[1.02,1,1.0],gam:[1,1,1.03],sat:1.08,con:1.04},ridge:[5,40,[.05,.07,.12]],lh:470,motes:'fire'}];
export const DAWN={...CH[4],wave:.34,sun:[.62,.13,-.78],sunC:[5,2.75,1.6],zen:[.07,.17,.4],hor:[1.05,.52,.36],low:[.16,.13,.16],halo:[1.9,.95,.5],cl:[1.35,.74,.62],cd:[.34,.27,.4],cover:.5,seed:52,stars:0,disc:[22,13,7],discR:.9995,env:1,fog:[.5,.31,.31],fogS:[1.3,.7,.4],fogD:.0019,deep:[.01,.035,.06],scat:[.06,.2,.2],shaft:1,exp:.74,grade:{lift:[.01,.006,.024],gain:[1.03,1,.96],gam:[1,1,1.02],sat:1.14,con:1.12},motes:'gold',birds:1,ridge:[2,45,[.2,.16,.22]]};
export const DARK=[[1.6,3.2,'And then it went out.'],[6.2,3.6,'It’s all right.'],[10.4,99,'Put your hand around it.']];
export const RELIT='Every light I had left behind me came to look for me.';
export const CLIMB=[[1.2,4,'The door was open. It’s always open.'],[6,99,'Carry it up.']];
export const LIT=[[2.2,4.4,'And across the water, somebody’s window filled with light.'],[8.4,3.6,'Goodnight, Grandad.']];
export const DAWN_SAY=[[2,4.2,'We took the first ferry.'],[7.4,4.8,'There were boats on every stair, and every sill. Hundreds of them.'],[13.4,4.4,'All folded from the same letter. Dear you.'],[19,4.2,'He’d forgotten who they were for.'],[24.4,4.8,'He hadn’t forgotten to make them.'],[31.4,4.6,'He’d lost my name. That was all right. I had it with me.'],[38,4.8,'“There you are,” he said.']];
