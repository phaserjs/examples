//  RenderTexture.saveTexture, and TextureManager.renameTexture, which it calls, no longer give a texture a key
//  which another texture has. They log 'Texture key already in use' to the console, and the texture which had
//  the key keeps it. Before, the new texture took the key, and the old one was left out of the Texture Manager,
//  holding its memory, with nothing to free it, so a Scene which saved under the same key each time it ran
//  leaked a texture each time. Removing the old texture first frees the key, so the image shows the blue texture.
//  renameTexture with a key the Texture Manager doesn't have now returns false and changes nothing. Before, it
//  renamed the __MISSING texture, and returned true.
//  The console shows three 'Texture key already in use' errors, which are expected.

class Example extends Phaser.Scene
{
    create ()
    {
        const textures = this.textures;

        const red = this.add.renderTexture(0, 0, 64, 64).setVisible(false).fill(0xff0000).render();
        const blue = this.add.renderTexture(0, 0, 64, 64).setVisible(false).fill(0x0000ff).render();
        const redTexture = red.texture;
        const blueKey = blue.texture.key;

        red.saveTexture('doodle');
        blue.saveTexture('doodle');

        const checks = [
            { label: 'the red texture kept the key', pass: textures.get('doodle') === redTexture },
            { label: 'the blue texture kept its own key', pass: blue.texture.key === blueKey && textures.get(blueKey) === blue.texture },
            { label: 'renameTexture to a key in use returned false', pass: textures.renameTexture(blueKey, 'doodle') === false }
        ];

        //  As a Scene which restarts does: the Render Texture which saved 'doodle' is destroyed,
        //  and a new one saves under the same key, then is destroyed in its turn.
        const count = Object.keys(textures.list).length;

        red.destroy();

        const next = this.add.renderTexture(0, 0, 64, 64).setVisible(false).fill(0x00ff00).render();
        const nextTexture = next.texture;

        next.saveTexture('doodle');
        next.destroy();

        checks.push({ label: 'the saved red texture outlived its Render Texture, and kept the key', pass: textures.get('doodle') === redTexture && redTexture.manager === textures });
        checks.push({ label: 'the texture of the next Render Texture went with it', pass: nextTexture.manager === null });
        checks.push({ label: `no texture was left behind (${Object.keys(textures.list).length} of ${count})`, pass: Object.keys(textures.list).length === count });

        //  Removing the old texture frees the key
        textures.remove('doodle');
        blue.saveTexture('doodle');

        checks.push({ label: 'once removed, the key could be saved again', pass: textures.get('doodle') === blue.texture });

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
