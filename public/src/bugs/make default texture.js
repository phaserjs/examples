//  The Creators below now use the __DEFAULT texture when their config has no key, as their Factories do, so
//  nothing should show the green and black __MISSING texture, and every line should pass. Before the fix, they
//  gave the Game Object a key of null, or an empty string for a TileSprite, which the Texture Manager can't
//  find, so each one showed the __MISSING texture, and a Rope took the multiply tint mode, not the fill one.

class Example extends Phaser.Scene
{
    create ()
    {
        const made = {
            image: this.make.image({ x: 100, y: 400 }),
            sprite: this.make.sprite({ x: 160, y: 400 }),
            rope: this.make.rope({ x: 220, y: 400 }),
            particles: this.make.particles({ x: 280, y: 400, config: { emitting: false } }),
            blitter: this.make.blitter({ x: 340, y: 400 }),
            stamp: this.make.stamp({ x: 400, y: 400 }),
            nineslice: this.make.nineslice({ x: 460, y: 400, width: 40, height: 40 }),
            mesh2d: this.make.mesh2d({ x: 520, y: 400 }),
            tileSprite: this.make.tileSprite({ x: 600, y: 400, width: 40, height: 40 })
        };

        const checks = Object.keys(made).map(name =>
        {
            const key = made[name].texture.key;

            return { label: `make.${name} uses __DEFAULT (got ${key})`, pass: key === '__DEFAULT' };
        });

        const rope = made.rope;

        checks.push({ label: `make.rope uses the fill tint mode (got ${rope.tintMode})`, pass: rope.tintMode === Phaser.TintModes.FILL });

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 26, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
