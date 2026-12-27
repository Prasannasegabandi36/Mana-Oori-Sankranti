// Registry order matches the six signs on the village map.
const Family = (() => {
  const guest = (name,role,request,thanks,action) => ({
    name, role, request, thanks, action, src:'assets/people/'+name.toLowerCase()+'.svg'
  });
  const cast = [
    guest('Thatha','Grandfather',
      'When your mother was little, we would race to gather five bundles before sunrise. Think you can beat her time?',
      'That crackle takes me right back. Save me a seat by your grandmother tonight.',
      'Gather firewood'),
    guest('Amma','Mother',
      'Your grandmother taught me to draw a muggu with rice flour. I’ll lay down the lines. Will you pick the colours?',
      'Look how the colours catch the light! I’ve left your muggu in the square so everyone can see it.',
      'Colour a muggu'),
    guest('Arjun','Friend',
      'We made this kite from my old school notebook. I’ll hold the spool. Can you steer through six marigolds?',
      'All six! Let’s tie those flowers to the string and hang it over the feast.',
      'Fly our kite'),
    guest('Ammamma','Grandmother',
      'I’ve kept the first rice of the harvest for you. Help me find the right bowls, then stir when the marker is green.',
      'There’s a little extra jaggery at the bottom. That spoonful is yours, Tara.',
      'Cook together'),
    guest('Meera','Friend',
      'Chinni followed my flower garland all the way to the pond. Turn the road tiles so our calf can find her red roof.',
      'Chinni’s home! See her ears twitch? She knows the sound of the dinner plates.',
      'Bring Chinni home'),
    guest('Nanna','Father',
      'Rain clouds over the bund! I’ll carry the baskets. You pick the golden rice and leave the green stalks to ripen.',
      'Every bundle is dry. Tonight, when we sit down to eat, you’ll know exactly where our rice came from.',
      'Harvest rice')
  ];
  // Solo and shared-device games have independent save slots. Nicknames are
  // never stored. Finishing a new place hands off to the other player.
  function load(record,designs){
    const stars=cast.map((_,i)=>[1,2,3].includes(record?.stars?.[i])?record.stars[i]:0);
    const order=[];
    for(const i of Array.isArray(record?.order)?record.order:[]){
      if(Number.isInteger(i)&&stars[i]&&!order.includes(i)) order.push(i);
    }
    stars.forEach((s,i)=>{if(s&&!order.includes(i)) order.push(i);});
    const a=record?.art;
    const valid=Number.isInteger(a?.id)&&designs[a.id]&&Array.isArray(a.fills)
      &&a.fills.length===designs[a.id].colors.length
      &&a.fills.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c));
    const feast=[1,2,3].includes(record?.feast)?record.feast:0;
    return {stars,order,art:valid?a:null,feast};
  }
  function award(save,id,s){
    if(!save.stars[id]) save.order.push(id);
    save.stars[id]=Math.max(save.stars[id],s);
  }
  const turn=save=>save.order.length%2+1;
  function scorecard(save){
    const scores=[0,0];
    save.order.forEach((id,i)=>scores[i%2]+=save.stars[id]);
    return scores;
  }
  return {cast,load,award,turn,scorecard};
})();
if(typeof module!=='undefined') module.exports=Family;
