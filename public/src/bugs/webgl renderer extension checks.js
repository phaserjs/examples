//  renderer.hasExtension(name) now returns true or false. Before, it returned the position of the name in the
//  renderer's list of supported extensions: 0, which is false, for the first one, and -1, which is true, for a
//  name the browser doesn't have. getExtension relies on it, so it returned null for the first extension in the list.
//  renderer.getCompressedTextureName now returns null for a base format the device lacks, for 'IMG', and when no
//  format is given. Before, the first two threw a TypeError, and the last returned undefined.

class Example extends Phaser.Scene
{
    create ()
    {
        const renderer = this.sys.renderer;
        const extensions = renderer.supportedExtensions;
        const first = extensions[0];
        const last = extensions[extensions.length - 1];

        const attempt = (fn) =>
        {
            try
            {
                return { value: fn() };
            }
            catch (error)
            {
                return { error: error.message };
            }
        };

        const checks = [
            { label: `hasExtension('${first}') is true`, pass: renderer.hasExtension(first) === true },
            { label: `hasExtension('${last}') is true`, pass: renderer.hasExtension(last) === true },
            { label: 'hasExtension(\'NOT_AN_EXTENSION\') is false', pass: renderer.hasExtension('NOT_AN_EXTENSION') === false },
            { label: `getExtension('${first}') is not null`, pass: renderer.getExtension(first) !== null },
            { label: 'getExtension(\'NOT_AN_EXTENSION\') is null', pass: renderer.getExtension('NOT_AN_EXTENSION') === null }
        ];

        const families = Object.keys(renderer.compression);

        //  A compressed texture family which this device doesn't support, if there is one
        const missing = families.find(family => !renderer.compression[family]);

        if (missing)
        {
            const result = attempt(() => renderer.getCompressedTextureName(missing, 0x93B0));

            checks.push({ label: `getCompressedTextureName('${missing}', 0x93B0) is null`, pass: !result.error && result.value === null });
        }

        const img = attempt(() => renderer.getCompressedTextureName('IMG', 0x8C00));

        checks.push({ label: 'getCompressedTextureName(\'IMG\', 0x8C00) is null', pass: !img.error && img.value === null });

        //  A family which this device does support, if there is one
        const supported = families.find(family => renderer.compression[family] && typeof renderer.compression[family] === 'object');

        if (supported)
        {
            const formats = renderer.compression[supported];
            const format = Object.keys(formats)[0];

            checks.push({ label: `getCompressedTextureName('${supported}', ${format}) is its name`, pass: renderer.getCompressedTextureName(supported, format) === formats[format] });
            checks.push({ label: `getCompressedTextureName('${supported}') is null`, pass: renderer.getCompressedTextureName(supported) === null });
        }

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 28, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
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
