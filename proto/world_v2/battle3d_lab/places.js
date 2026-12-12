/* 試作の場所。場(盤の大きさ・マスの地形の配り方)は今の勝負と同じ決まり(theme=battle.js の場所の名前)。
 * shape=立体の形(共通の部品: hill 丘 / pond 池のくぼ地 / ruins 段々の遺跡 / crater 火口) / time=光と空(day・evening・night) / backdrop=遠景 */
window.LAB_PLACES={
  pond:   { jp:'夜のため池',       theme:'stream',   backdrop:'olive',  shape:'pond',   time:'night' },
  arena:  { jp:'白い都の闘技場',   theme:'stadium',  backdrop:'agora',  shape:'ruins',  time:'day' },
  hill:   { jp:'オリーヴァ村の丘', theme:'olive',    backdrop:'olive',  shape:'hill',   time:'evening' },
  sea:    { jp:'海辺の岩場',       theme:'seaside',  backdrop:'aegean', shape:'pond',   time:'day' },
  volcano:{ jp:'火山',             theme:'volcanic', backdrop:'olive',  shape:'crater', time:'evening' },
};
