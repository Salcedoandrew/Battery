/* ///////////////////////////////
// Input validation
//
// Pure helpers with no Electron dependency, so the security
// regression tests can require them under plain node.
// /////////////////////////////*/

// A maintain level is a percentage (10-100) or a range like 70-80,
// mirroring valid_percentage/valid_percentage_range in battery.sh.
// Returns the normalized string, or undefined for anything else.
// Callers interpolate the result into shell commands, so this must
// never pass through shell metacharacters.
const parse_maintain_percentage = value => {

    if( typeof value !== 'string' ) return undefined
    const match = value.trim().match( /^(\d{1,3})(?:-(\d{1,3}))?$/ )
    if( !match ) return undefined

    const [ , lower, upper ] = match
    const in_range = n => Number( n ) >= 10 && Number( n ) <= 100
    if( !in_range( lower ) ) return undefined
    if( upper !== undefined && ( !in_range( upper ) || Number( lower ) >= Number( upper ) ) ) return undefined

    return upper === undefined ? lower : `${ lower }-${ upper }`
}

// A plain macOS short username, never root. The GUI interpolates
// $USER into the osascript administrator-privileges shell string
// that runs setup.sh, so quotes/semicolons/whitespace must be
// impossible here.
const is_valid_username = value => typeof value === 'string'
    && value.length <= 64
    && value !== 'root'
    && /^[A-Za-z_][A-Za-z0-9._-]*$/.test( value )

module.exports = {
    parse_maintain_percentage,
    is_valid_username
}
