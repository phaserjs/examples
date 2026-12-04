import { W, H, COLORS, FONT, hex, span, clamp } from '../config.js';
import { Act } from '../Act.js';
import { display, slam } from '../ui.js';

const INSTALL = '$ npm install phaser@4.3.0';

//  The last hit of the track, and its tail: the logo, the version, where to get it,
//  and the Phaser character, who stays until you click to watch it again.
export class End extends Act
{
    enter ()
    {
        const scene = this.scene;
        const show = this.show;
        const layer = this.layer.setDepth(6);
        const middle = 800;

        show.post.fade = 0;
        show.post.lens = 1;
        show.post.hit(1);
        show.code.clear().hide();
        show.caption.clear();

        scene.cameras.main.shake(500, 0.012);

        //  The same sky the show began under.
        this.sky = scene.add.sky([ 0x05030c, 0x0e0830, [ 0x3a1466, 58 ], [ 0xb02a7c, 80 ], [ 0xff7a3d, 93 ], 0xffd166 ]).setBandHeight(20).setDepth(0);
        this.stars = this.sky.addStars({ count: 700, layers: 4, size: 3, farSize: 1, speedX: -8, farAlpha: 0.25, color: 0xffffff, farColor: 0x9fd8ff });
        layer.add(this.sky);

        this.dude = scene.add.image(1610, H + 760, 'dude-creator').setOrigin(0.5, 1).setDepth(3);
        layer.add(this.dude);
        scene.tweens.add({ targets: this.dude, y: H + 30, duration: 900, delay: 500, ease: 'Back.easeOut' });

        this.logo = scene.add.image(middle, 210, 'logo').setDepth(5).setScale(0.9);
        layer.add(this.logo);
        slam(scene, this.logo, 260, 2);

        const version = display(scene, middle, 440, '4.3  ARRAKIS', 96, [ '#ffffff', hex(COLORS.gold), hex(COLORS.pink) ]).setDepth(5);

        version.setShadow(0, 6, 'rgba(5,3,12,0.8)', 20, false, true);
        layer.add(version);
        slam(scene, version, 300, 1.6);

        this.at(1, () =>
        {
            const out = display(scene, middle, 636, 'OUT NOW.', 176, [ '#ffffff', '#ffffff', hex(COLORS.cyan) ]).setDepth(5);

            out.setShadow(0, 10, 'rgba(5,3,12,0.85)', 30, false, true);
            layer.add(out);
            slam(scene, out, 200, 2.2);

            show.post.hit(0.6, COLORS.pink);
            scene.cameras.main.shake(300, 0.008);
        });

        this.at(2, () =>
        {
            const line = scene.add.text(middle, 806, 'Everything you just watched ran live, in Phaser.', { fontFamily: FONT.light, fontSize: 36, color: '#ffffff', padding: { x: 6, y: 6 } }).setOrigin(0.5).setDepth(5);

            line.setShadow(0, 3, 'rgba(5,3,12,0.9)', 12, false, true);
            layer.add(line);
            slam(scene, line, 300, 1.15);
        });

        this.install = scene.add.text(middle, 884, '', { fontFamily: FONT.monoBold, fontSize: 46, color: hex(COLORS.gold), padding: { x: 6, y: 6 } }).setOrigin(0.5).setDepth(5);
        this.install.setShadow(0, 3, 'rgba(5,3,12,0.9)', 12, false, true);
        layer.add(this.install);

        this.shown = -1;

        this.at(4.5, () =>
        {
            const site = display(scene, middle, 968, 'phaser.io', 70, [ '#ffffff', hex(COLORS.cyan) ]).setDepth(5);

            site.setShadow(0, 4, 'rgba(5,3,12,0.9)', 14, false, true);
            layer.add(site);
            slam(scene, site, 240, 1.5);
        });

        this.hint = scene.add.text(middle, 1044, 'click to watch it again', { fontFamily: FONT.light, fontSize: 30, color: '#ffffff', padding: { x: 6, y: 6 } }).setOrigin(0.5).setDepth(5).setAlpha(0);
        layer.add(this.hint);
    }

    update (bar)
    {
        const show = this.show;
        const time = show.now;

        //  The install line types itself over bars 3 and 4.
        const shown = Math.floor(clamp(span(bar, 3, 4.2)) * INSTALL.length);

        if (shown !== this.shown)
        {
            this.shown = shown;
            this.install.setText(INSTALL.substring(0, shown));

            if (shown > 0 && shown < INSTALL.length)
            {
                show.typeSound();
            }
        }

        this.logo.y = 210 + Math.sin(time * 1.3) * 6;
        this.dude.rotation = Math.sin(time * 1.1) * 0.015 + show.pointer.x * 0.01;
        this.stars.speedX = -8 - show.pulse * 6;

        //  Once the show is over, the hint to click comes up.
        this.hint.setAlpha((show.state === 'over') ? 0.5 + Math.sin(time * 4) * 0.3 : 0);
    }

    exit ()
    {
        this.layer.removeAll(true);
    }
}
