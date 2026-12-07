import { W, H, COLORS, FONT, hex, clamp, span, easeOut, easeInOut, smooth, lerp } from '../config.js';
import { Act } from '../Act.js';
import { buildCastle, G } from '../world/Castle.js';
import { display, label, slam, fadeOut } from '../ui.js';

//  A point on a smooth curve through a list of points, each [ x, y, z ], at u from 0 to 1.
const curve = (points, u, out) =>
{
    const last = points.length - 1;
    const scaled = clamp(u) * last;
    const i = Math.min(last - 1, Math.floor(scaled));
    const t = scaled - i;
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(last, i + 2)];

    for (let a = 0; a < 3; a++)
    {
        out[a] = 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t * t * t);
    }

    return out;
};

//  The drop: 27 bars around a castle in a lake of lava, in the manner of the flybys
//  which 3D engines of the 1990s opened with. Six shots, cut on the bar.
export class Flyby extends Act
{
    build ()
    {
        this.layer = this.scene.add.layer().setVisible(false);
        this.castle = buildCastle(this.scene);
        this.castle.setVisible(false);
        this.castle.addTo(this.layer);

        this.eye = [ 0, 0, 0 ];
        this.aim = [ 0, 0, 0 ];
        this.rocketNow = { x: 0, y: 0, z: 0 };
        this.rocketNext = { x: 0, y: 0, z: 0 };

        const keep = this.castle.keep;
        const beaconY = this.castle.beaconY;

        //  Each shot fills in where the camera is, and what it looks at, from how far through it is.
        this.shots = [
            {
                //  Over the lava, towards the castle.
                from: 0,
                to: 4,
                move: (u, eye, aim) =>
                {
                    curve([ [ -170, 10, 320 ], [ -105, 7, 225 ], [ -44, 13, 158 ], [ 24, 27, 104 ] ], smooth(u), eye);
                    curve([ [ 0, 34, 0 ], [ 0, 28, 10 ], [ 0, 25, 0 ], [ 0, 31, -8 ] ], u, aim);
                }
            },
            {
                //  Down the bridge, between the torches, and in through the gate.
                from: 4,
                to: 8,
                move: (u, eye, aim) =>
                {
                    curve([ [ 2, G + 9, 186 ], [ -1.4, G + 3.4, 132 ], [ 1.3, G + 2.7, 84 ], [ 0, G + 2.9, 44 ], [ 0, G + 3.1, 23 ], [ 1, G + 3.6, 13 ] ], u, eye);
                    curve([ [ 0, G + 5, 110 ], [ 0, G + 5, 50 ], [ 0, G + 6, 10 ], [ 0, G + 10, -11 ], [ 0, G + 13, -11 ], [ 0, G + 15, -11 ] ], u, aim);
                }
            },
            {
                //  Around the yard.
                from: 8,
                to: 12,
                move: (u, eye, aim) =>
                {
                    //  The hall is to the left and the keep at the back, so the circle is in the open part.
                    const angle = 1.75 + smooth(u) * 3.7;

                    eye[0] = 7 + Math.cos(angle) * 9;
                    eye[1] = G + 3.2 + u * 4.6;
                    eye[2] = 8 + Math.sin(angle) * 9;

                    aim[0] = 0;
                    aim[1] = lerp(G + 3, G + 17, smooth(u));
                    aim[2] = lerp(5, -11, smooth(u));
                }
            },
            {
                //  Up and around the keep, to the beacon.
                from: 12,
                to: 16,
                move: (u, eye, aim) =>
                {
                    const angle = 0.85 + easeInOut(u) * 5.1;
                    const radius = lerp(35, 15, smooth(u));

                    eye[0] = keep.x + Math.cos(angle) * radius;
                    eye[1] = lerp(G + 17, beaconY + 7, smooth(u));
                    eye[2] = keep.z + Math.sin(angle) * radius;

                    aim[0] = keep.x;
                    aim[1] = lerp(G + 18, beaconY, easeOut(u));
                    aim[2] = keep.z;
                }
            },
            {
                //  With the rocket: first ahead of it, looking back, then swinging around behind.
                from: 16,
                to: 21,
                move: (u, eye, aim, time) =>
                {
                    const now = this.castle.rocketAt(time, this.rocketNow);
                    const next = this.castle.rocketAt(time + 0.3, this.rocketNext);
                    const heading = Math.atan2(next.x - now.x, next.z - now.z);
                    const around = heading + lerp(0.6, Math.PI - 0.75, easeInOut(span(u, 0.1, 0.8)));
                    const distance = lerp(8, 11.5, u);

                    eye[0] = now.x + Math.sin(around) * distance;
                    eye[1] = now.y + lerp(1.2, 3.6, u);
                    eye[2] = now.z + Math.cos(around) * distance;

                    aim[0] = now.x;
                    aim[1] = now.y + 0.4;
                    aim[2] = now.z;
                }
            },
            {
                //  Up and away, until the whole of it is in view.
                from: 21,
                to: 27,
                move: (u, eye, aim) =>
                {
                    const angle = 2.2 - easeOut(u) * 1.5;
                    const radius = lerp(70, 230, easeOut(u));

                    eye[0] = Math.cos(angle) * radius;
                    eye[1] = lerp(30, 92, easeOut(u));
                    eye[2] = 30 + Math.sin(angle) * radius;

                    aim[0] = 0;
                    aim[1] = lerp(26, 16, u);
                    aim[2] = lerp(0, 40, u);
                }
            }
        ];
    }

    warm (on)
    {
        this.layer.setVisible(on);
        this.castle.setVisible(on);

        if (on)
        {
            this.castle.world.camera.setPosition(0, G + 40, 120).lookAt(0, G + 10, 0);
        }
    }

    enter ()
    {
        const scene = this.scene;
        const show = this.show;
        const layer = this.layer;
        const world = this.castle.world;

        this.castle.setVisible(true);
        show.post.fade = 0;
        show.post.vignette = 0.7;
        show.post.grain = 0.045;

        this.stat = label(scene, W - 88, 88, '', 22, '#ffffff', FONT.mono).setOrigin(1, 0.5).setAlpha(0.7);
        this.stat.setShadow(0, 2, 'rgba(5,3,12,0.9)', 8, false, true);
        layer.add(this.stat);

        this.cues = [];

        const cut = (bar, fn) => this.at(bar, () =>
        {
            show.post.hit(0.45);
            show.post.kick(0.25);
            fn();
        });

        //  Shot 1.
        this.at(0, () =>
        {
            show.post.hit(1);
            scene.cameras.main.shake(400, 0.01);

            this.title = slam(scene, display(scene, W / 2, H / 2 - 40, 'WORLD3D', 250, [ '#ffffff', hex(COLORS.gold), hex(COLORS.lava) ]), 240, 3);
            this.title.setShadow(0, 10, 'rgba(5,3,12,0.8)', 30, false, true);
            layer.add(this.title);

            this.type('this.add.world3D(960, 540, 1920, 1080);', 0.1, 0.9);
        });

        this.at(1.6, () =>
        {
            fadeOut(scene, this.title, 500);
            show.caption.set('WORLD3D', 'New in Phaser 4.3: a lit, shadowed 3D world in one Game Object', { color: COLORS.gold });
        });

        this.at(2.2, () => this.type('this.add.shader(stars);  world.addTerrain(0, 0, 0, 860, 110, 860, heights);', 2.2, 3.6));

        //  Shot 2.
        cut(4, () =>
        {
            show.caption.set('TILED LIGHTS', '', { color: COLORS.orange });
            this.lightCaption = true;
            this.type('world.setTiledLights();    //  up to 255 lights in view', 4.1, 5.2);
            show.sfx('whoosh', { volume: 0.5 });
        });

        //  Shot 3.
        cut(8, () =>
        {
            this.lightCaption = false;
            show.caption.set('SHADOWS', 'Soft, real time, and over every normal-mapped stone', { color: COLORS.cyan });
            this.type('world.setShadows(120, 2048);', 8.1, 8.9);
        });

        this.at(10, () => this.type('this.load.image(\'stone\', [ \'stone.webp\', \'stone-n.webp\' ]);', 10, 11.2));

        //  Shot 4.
        cut(12, () =>
        {
            show.caption.set('GLOW', 'Fire, lava, windows and one very large crystal', { color: COLORS.cyan });
            this.type('world.setGlow();  crystal.setGlow(1);', 12.1, 13);
        });

        this.at(14, () => this.type('world.addParticles(x, y, z, \'flares\', fire);    //  moved by the GPU', 14, 15.2));

        //  Shot 5.
        cut(16, () =>
        {
            show.caption.set('BUILT IN CODE', 'That rocket is a lathe and eight shapes, with no model files', { color: COLORS.pink });
            this.type('world.createLathe(\'rocket\', outline, 18);', 16.1, 17);
            show.sfx('flyby', { volume: 0.6 });
        });

        this.at(18.5, () => this.type('rocket.add([ fins, engine, canopy, pilot ]);', 18.5, 19.6));

        //  Shot 6.
        cut(21, () =>
        {
            show.caption.set('+29 KB', 'gzipped, and that\'s all World3D adds to Phaser', { color: COLORS.gold, size: 150 });
            this.type('//  the sky, the terrain, the lights, the shadows, the glow: 29 KB', 21.1, 22.6);
        });

        this.at(24, () =>
        {
            show.caption.set('NO PLUGINS', 'No editor, no install, one script tag, and this', { color: COLORS.pink });
        });

        this.at(26, () =>
        {
            show.caption.clear();
            show.code.hide();
            show.sfx('whoosh', { volume: 0.6, rate: 0.6 });
        });
    }

    update (bar, delta)
    {
        const show = this.show;
        const time = show.now;
        const world = this.castle.world;
        const camera = world.camera;
        const shot = this.shots.find(s => bar >= s.from && bar < s.to) || this.shots[this.shots.length - 1];
        const u = span(bar, shot.from, shot.to);

        this.castle.update(time);

        shot.move(u, this.eye, this.aim, time);

        //  The pointer leans the camera a little, so you can tell it is live.
        camera.setPosition(this.eye[0], this.eye[1], this.eye[2]);
        camera.lookAt(this.aim[0], this.aim[1], this.aim[2]);
        camera.moveRight(show.pointer.x * 1.2);
        camera.moveUp(-show.pointer.y * 0.8);
        camera.lookAt(this.aim[0], this.aim[1], this.aim[2]);

        //  The field of view is wider while it flies with the rocket.
        camera.fov = 62 + ((shot === this.shots[4]) ? 10 : 0);

        this.stat.setText(world.lightsDrawn + ' lights   ' + world.drawCalls + ' draw calls');

        if (this.lightCaption && show.caption.items[0] && !this.lightLine)
        {
            this.lightLine = this.scene.add.text(110, 150 + 92 * 1.06 + 30, '', {
                fontFamily: FONT.light, fontSize: 34, color: '#f4f0ff', padding: { x: 6, y: 6 }
            }).setShadow(0, 3, 'rgba(5,3,12,0.9)', 10, false, true);

            show.caption.layer.add(this.lightLine);
            show.caption.items.push(this.lightLine);
        }

        if (this.lightLine)
        {
            if (this.lightCaption && this.lightLine.active)
            {
                this.lightLine.setText(world.lightsDrawn + ' lights in view right now, and every one is real');
            }
            else
            {
                this.lightLine = null;
            }
        }

        //  Out to black over the last bar.
        show.post.fade = easeInOut(span(bar, 26.1, 26.95));
    }

    exit ()
    {
        const show = this.show;

        show.post.vignette = 0.55;
        show.post.grain = 0.035;
        show.caption.clear();

        this.lightLine = null;
        this.lightCaption = false;
        this.castle.setVisible(false);
        this.layer.remove(this.castle.sky.shader);
        this.layer.remove(this.castle.world);
        this.layer.removeAll(true);
        this.castle.addTo(this.layer);
    }
}
