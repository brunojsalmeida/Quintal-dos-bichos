(() => {
  'use strict';
  const colors = {g:'#294937', l:'#689561', w:'#fffbe6', y:'#ffce60', a:'#d9913a', b:'#794f32', t:'#a5d098', p:'#e8bc7d', k:'#51452d'};
  // Small grid-drawn icons share the landscape's pixel scale.
  const shapes = {
    sprout: [
      '................','...........ttt..','..........tttt..','.........tltt...','..lllll..llt....','..ltttlllll.....','...lltttll......','.....llll.......',
      '.......ll.......','....yyyyyyyy....','...ypppppppay...','..ypppppppaayy..','..yaappaaapayy..','...yaaaaaaay....','....yyyyyyy.....','................'
    ],
    map: [
      '................','................','.gggg....gggg...','.gwwggggggwwggg.','.gwwgtttgtwwg.g.','.gwwgtttgtwwg.g.','.gwwgtttgtwwg.g.',
      '.gwwgtttgtwwg.g.','.gwwgtttgtwwg.g.','.gwwgtttgtwwg.g.','.gwwgtttgtwwg.g.','.ggggtttggggg.g.','....ggggg...ggg.','................'
    ],
    sound: ['................','.........gg.....','........ggg..g..','.......gggg...g.','...gggggggg.g.g.','...gwwggggg..g.g','...gwwggggg..g.g','...gwwggggg..g.g','...gwwggggg..g.g','...gggggggg.g.g.','.......gggg...g.','........ggg..g..','.........gg.....'],
    help: ['................','.....gggggg.....','...ggwwwwwwgg...','..gwwwggggwwwg..','..gwwggwwggwwg..','.gwwwwwwwggwwwg.','.gwwwwwwggwwwwg.','.gwwwwwggwwwwwg.','.gwwwwwggwwwwwg.','.gwwwwwwwwwwwwg.','..gwwwwggwwwwg..','..gwwwwggwwwwg..','...ggwwwwwwgg...','.....gggggg.....'],
    pin: ['................','.....ggggg......','....gtttttg.....','...gttwwwttg....','...gttwwwttg....','...gttwwwttg....','...gtttttttg....','....gtttttg.....','....ggtttgg.....','.....ggtgg......','......ggg.......','.......g........'],
    toolbox: ['................','.....kkkkkk.....','....kbbaabbk....','....kbk..kbk....','..kkkkkkkkkkkk..','.kppppppppppppk.','.kppppppppppppk.','.kaaaaaaaaaaaak.','.kkkkkkyykkkkkk.','.kbaaaayyaaaabk.','.kbaaaaaaaaaabk.','.kbaaaaaaaaaabk.','.kbbbbbbbbbbbbk.','..kkkkkkkkkkkk..'],
    undo: ['................','......gg........','.....ggg........','....gggg........','...ggggggggg....','..ggggggggggg...','...gggg.....gg..','....ggg......gg.','.....gg......gg.','.............gg.','.............gg.','...........ggg..','.......gggggg...'],
    play: ['................','....gg..........','....ggg.........','....gggg........','....ggggg.......','....gggggg......','....ggggggg.....','....gggggggg....','....gggggggg....','....ggggggg.....','....gggggg......','....ggggg.......','....gggg........','....ggg.........','....gg..........'],
    chat: ['................','................','...gggggggggg...','..gwwwwwwwwwwg..','..gwwwwwwwwwwg..','..gwwwgwwwgwwg..','..gwwwgwwwgwwg..','..gwwwwwwwwwwg..','..gwwwwwwwwwwg..','...gggwwwgggg...','.....gwwg.......','.....gwg........','.....gg.........'],
    book: ['................','.....kkkkkkkkk..','...kkpyyyyyyyk..','..kbbkyyyyyyyk..','..kbbkykkkkyyk..','..kbbkyyyyyyyk..','..kbbkykkkyyyk..','..kbbkyyyyyyyk..','..kbbkyyyyyyyk..','..kbbkyyyyyyyk..','..kkkkkkkkkkkk..','..kwwwwwwwwwk...','...kkkkkkkkkk...']
  };
  shapes.mute = ['................','.......gg.......','......ggg.......','.....gggg.......','..ggggggg.......','..gwwgggg.g...g.','..gwwgggg..g.g..','..gwwgggg...g...','..gwwgggg..g.g..','..ggggggg.g...g.','.....gggg.......','......ggg.......','.......gg.......'];
  for (const canvas of document.querySelectorAll('canvas[data-icon]')) {
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext('2d');
    shapes[canvas.dataset.icon].forEach((row, y) => Array.from(row).forEach((key, x) => {
      if (colors[key]) { ctx.fillStyle = colors[key]; ctx.fillRect(x, y, 1, 1); }
    }));
  }
})();
