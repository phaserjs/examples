//  Three game config settings should work as the GameConfig docs say. An array of plugin names as `plugins` should set
//  the default Scene plugins, so this Scene has a Clock, a Loader and a Tween Manager, and no Data Manager or Lights.
//  `input: false` should turn off the keyboard, mouse and touch input. A top-level `mode` should set the scale mode,
//  so the game fits the page. Before the fix, the plugins array and `input: false` did nothing, so every default
//  plugin and input device was made, and the top-level `mode` was ignored, so the game didn't scale.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('logo', 'assets/sprites/phaser3-logo.png');
    }

    create ()
    {
        const logo = this.add.image(400, 450, 'logo');

        this.tweens.add({
            targets: logo,
            y: 500,
            duration: 1000,
            ease: 'Sine.inOut',
            yoyo: true,
            repeat: -1
        });

        const gameConfig = this.game.config;

        const checks = [
            { label: 'the default Scene plugins are the 3 in the array', pass: gameConfig.defaultPlugins.join() === 'Clock,Loader,TweenManager' },
            { label: 'the Scene has a Clock, a Loader and a Tween Manager', pass: !!(this.sys.time && this.sys.load && this.sys.tweens) },
            { label: 'the Scene has no Data Manager and no Lights', pass: !this.sys.data && !this.sys.lights },
            { label: 'input: false turned off the keyboard, mouse and touch', pass: !gameConfig.inputKeyboard && !gameConfig.inputMouse && !gameConfig.inputTouch },
            { label: 'the Input Manager made no keyboard, mouse or touch manager', pass: !this.game.input.keyboard && !this.game.input.mouse && !this.game.input.touch },
            { label: 'the top-level mode set the scale mode to FIT', pass: this.scale.scaleMode === Phaser.Scale.FIT }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    mode: Phaser.Scale.FIT,
    input: false,
    plugins: [ 'Clock', 'Loader', 'TweenManager' ],
    scene: Example
};

const game = new Phaser.Game(config);
