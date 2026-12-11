(() => {
  'use strict';

  function bindGreetings(screen, motion) {
    const choices = screen.querySelector('.title-selection');
    let nextFrame = 0;
    function greet(event) {
      const choice = event.target;
      if (!choice.matches('.title-choice') || motion.matches) return;
      // A radio can emit both click and change for the same gesture.
      cancelAnimationFrame(nextFrame);
      nextFrame = requestAnimationFrame(() => {
        if (screen.hidden || motion.matches) return;
        const animal = choice.closest('.title-world').querySelector('.title-friend');
        for (const hop of animal.getAnimations()) hop.cancel();
        animal.animate([
          { transform: 'translateY(0)', easing: 'ease-out' },
          { transform: 'translateY(-11%)', offset: .43, easing: 'ease-in' },
          { transform: 'translateY(0)', offset: .86, easing: 'ease-out' },
          { transform: 'translateY(-1%)', offset: .93 },
          { transform: 'translateY(0)' }
        ], { duration: 440 });
      });
    }
    choices.addEventListener('click', greet);
    choices.addEventListener('change', greet);
  }

  window.QuintalTitleArt = Object.freeze({ bindGreetings });
})();
