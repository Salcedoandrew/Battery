// Security regression tests. Dependency-free on purpose: they must run
// with plain `node --test` and no node_modules installed.
const { test } = require( 'node:test' )
const assert = require( 'node:assert' )
const fs = require( 'node:fs' )
const path = require( 'node:path' )

const app_dir = path.join( __dirname, '..' )
const pkg = JSON.parse( fs.readFileSync( path.join( app_dir, 'package.json' ), 'utf8' ) )

test( 'packaging uses an allowlist so build-time secrets cannot ship in app.asar', () => {

    // afterSign.js loads APPLEID/APPLEIDPASS/TEAMID via dotenv from
    // app/.env. electron-builder's default file set is **/* (dotfiles
    // included) and its built-in exclusions do not cover .env, so
    // without an allowlist a local notarized build would package the
    // Apple ID app-specific password into the distributed app.
    const files = pkg.build && pkg.build.files
    assert.ok( Array.isArray( files ) && files.length, 'build.files allowlist must exist' )

    // No catch-all pattern that would re-include .env or stray files
    for( const pattern of files ) {
        assert.notStrictEqual( pattern, '**/*', 'catch-all pattern re-includes .env' )
        assert.ok( !/^\*\*/.test( pattern ), `pattern ${ pattern } is a catch-all` )
        assert.ok( !pattern.includes( '.env' ), `pattern ${ pattern } must not name .env` )
        assert.ok( !pattern.includes( 'build_hooks' ), 'notarization hook must not ship' )
        assert.ok( !pattern.includes( 'test' ), 'tests must not ship' )
    }

    // The runtime entry points are still packaged (assets ship via
    // extraFiles to Resources, production deps are added by the builder)
    assert.ok( files.includes( 'main.js' ), 'main.js must be packaged' )
    assert.ok( files.some( pattern => pattern.startsWith( 'modules/' ) ), 'modules must be packaged' )

} )

test( 'maintain percentage from CLI output is validated before shell interpolation', () => {

    // status_csv echoes ~/.battery/maintain.percentage verbatim and
    // enable_battery_limiter interpolates it into a shell command, so
    // anything that is not a plain percentage/range must be dropped.
    const { parse_maintain_percentage } = require( '../modules/validation' )

    assert.strictEqual( parse_maintain_percentage( '80' ), '80' )
    assert.strictEqual( parse_maintain_percentage( ' 70-80\n' ), '70-80' )
    assert.strictEqual( parse_maintain_percentage( '100' ), '100' )

    for( const bad of [ '', '9', '101', '80-70', '80; id', '$(id)', '`id`', '80 && id', '80|id', 'abc', '80\nid', undefined, null ] ) {
        assert.strictEqual( parse_maintain_percentage( bad ), undefined, `must reject ${ JSON.stringify( bad ) }` )
    }

} )
