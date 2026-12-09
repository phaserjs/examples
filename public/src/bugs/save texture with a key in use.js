//  RenderTexture.saveTexture, and TextureManager.renameTexture, which it calls, now destroy the texture which had
//  the key they're given. Before, the new texture took the key, and the old one was left out of the Texture Manager,
//  holding its memory, with nothing to free it, so a Scene which saved under the same key each time it ran leaked
//  a texture each time. Passing false as the new overwrite argument keeps the old texture instead: nothing changes,
//  and 'Texture key already in use' is logged as a warning. The image at the bottom should be blue.
//  renameTexture with a key the Texture Manager doesn't have now returns false and changes nothing. Before, it
//  renamed the __MISSING texture, and returned true.
//  The console shows two 'Texture key already in use' warnings, which are expected.

class Example extends Phaser.Scene
{
    create ()
    {
        const textures = this.textures;

        const red = this.add.renderTexture(0, 0, 64, 64).setVisible(false).fill(0xff0000).render();
        const blue = this.add.renderTexture(0, 0, 64, 64).setVisible(false).fill(0x0000ff).render();
        const green = this.add.renderTexture(0, 0, 64, 64).setVisible(false).fill(0x00ff00).render();
        const redTexture = red.texture;
        const greenKey = green.texture.key;

        red.saveTexture('doodle');

        //  overwrite false: the red texture keeps the key
        green.saveTexture('doodle', false);

        const checks = [
            { label: 'with overwrite false, the red texture kept the key', pass: textures.get('doodle') === redTexture && redTexture.manager === textures },
            { label: 'with overwrite false, the green texture kept its own key', pass: green.texture.key === greenKey && textures.get(greenKey) === green.texture },
            { label: 'renameTexture with overwrite false returned false', pass: textures.renameTexture(greenKey, 'doodle', false) === false }
        ];

        //  As a Scene which restarts does: the Render Texture which saved 'doodle' is destroyed,
        //  and a new one saves under the same key
        const count = Object.keys(textures.list).length;

        red.destroy();
        blue.saveTexture('doodle');

        checks.push({ label: 'the blue texture took the key', pass: textures.get('doodle') === blue.texture && blue.texture.key === 'doodle' });
        checks.push({ label: 'the red texture which had the key was destroyed', pass: redTexture.manager === null });
        checks.push({ label: `no texture was left behind (${Object.keys(textures.list).length} of ${count - 1})`, pass: Object.keys(textures.list).length === count - 1 });

        //  A key the Texture Manager doesn't have
        checks.push({ label: 'renameTexture of a missing key returned false', pass: textures.renameTexture('nope', 'zzz') === false });
        checks.push({ label: 'the __MISSING texture kept its key', pass: textures.get('__MISSING').key === '__MISSING' && !textures.exists('zzz') });

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        //  This should be blue
        this.add.image(400, 450, 'doodle').setScale(2);

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
