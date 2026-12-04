import { W, H } from './config.js';
import { FilterShowPost } from './Post.js';
import { Show } from './Show.js';

//  The Phaser 4.3 launch reel. Phaser itself is loaded by the page, as a script of its own.

const start = (options = {}) =>
{
    const parent = options.parent || 'phaser-showcase';

    const game = new Phaser.Game({
        type: Phaser.WEBGL,
        parent,
        width: W,
        height: H,
        backgroundColor: '#05030c',
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        render: {
            antialias: true,
            mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
            powerPreference: 'high-performance',
            maxLights: 12,
            renderNodes: { FilterShowPost }
        },
        physics: {
            default: 'arcade',
            arcade: { gravity: { x: 0, y: 0 } }
        },
        audio: {
            disableWebAudio: false
        },
        banner: false
    });

    game.registry.set('showOptions', options);
    game.scene.add('Show', Show, true);

    return game;
};

window.PhaserShowcase = { start };

if (document.getElementById('phaser-showcase'))
{
    window.PhaserShowcase.game = start();
}
