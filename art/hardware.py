"""Touring hardware. Origin conventions match src/stage/hardware.ts."""
from math import cos,sin,tau
from geometry import Part

coal=0x191E26
shell=0x343941
alloy=0x697383
stripe=0xD49953
rim=0x9DA6B4
dark=0x0D1017
glass=0x324B63

def moving(detailed):
    # Optical axis +Z. Barrel centre is the tilt axle. The lens lies 272 mm ahead.
    b=Part('Optic' if detailed else 'OpticLow')
    y=Part('Yoke' if detailed else 'YokeLow')
    n=20 if detailed else 9
    if not detailed:
        b.spin((0,0,0),[(-.218,.138),(-.108,.203),(.117,.181),(.256,.14)],shell,n)
        b.spin((0,0,0),[(.25,.127),(.268,.121)],glass,n)
        for s in [-1,1]:y.box((s*.248,-.126,0),(.084,.377,.158),shell)
        y.box((0,-.366,0),(.62,.171,.338),coal)
        return b,y
    b.spin((0,0,0),[(-.226,.136),(-.215,.167),(-.121,.207),(.06,.207),(.157,.175)],shell,n)
    b.spin((0,0,0),[(-.231,.127),(-.222,.133)],dark,n)
    # Split bezel, lip and recessed multi-coated convex lens.
    b.spin((0,0,0),[(.143,.184),(.165,.174),(.244,.16),(.271,.143),(.271,.124),(.239,.12)],coal,n,caps=False)
    b.spin((0,0,0),[(.171,.176),(.18,.176)],alloy,n)
    b.spin((0,0,0),[(.246,.123),(.26,.099),(.268,.06),(.272,.018)],glass,n)
    b.spin((0,0,0),[(.266,.148),(.27,.144),(.272,.137)],rim,n,caps=False)
    for i in range(12):
        a=i*tau/12
        # Radial heat-dissipation ribs on the exhaust bell.
        b.tube([(.177*cos(a),.177*sin(a),-.201),(.211*cos(a),.211*sin(a),-.123),
                (.214*cos(a),.214*sin(a),-.065)],.009,coal,4,False)
    for i in range(-2,3):
        b.box((0,i*.042,-.235),(.192-abs(i)*.018,.012,.013),alloy)
    for s in [-1,1]:
        b.spin((s*.207,0,0),[(-.032,.075),(.032,.075)],coal,10,axis=0)
        # Each arm carries the tilt driver and a small index plate.
        y.box((s*.261,-.128,0),(.083,.431,.168),shell,.027)
        y.spin((s*.289,0,0),[(-.028,.085),(.028,.085)],coal,12,0)
        y.spin((s*.301,0,0),[(-.026,.06),(.026,.06)],alloy,12,0)
        y.box((s*.305,-.172,0),(.011,.105,.051),coal)
        y.box((s*.312,-.139,0),(.01,.014,.035),stripe)
        y.box((s*.265,-.433,0),(.062,.039,.218),dark)
    y.box((0,-.32,0),(.605,.086,.214),shell,.028)
    y.spin((0,0,0),[(-.393,.158),(-.352,.158)],alloy,14,1)
    y.box((0,-.419,0),(.63,.105,.36),coal,.031)
    y.box((0,-.413,.181),(.14,.039,.008),glass)
    y.tube([(.157,-.43,-.17),(.159,-.409,-.263),(.225,-.32,-.292),
        (.228,-.16,-.231),(.245,-.11,-.07)],.011,coal)
    return b,y

def twin():
    t=Part('Twin')
    t.box((0,0,-.127),(.623,.317,.226),shell,.037)
    t.box((0,0,-.018),(.581,.283,.022),coal)
    for s in [-1,1]:
        p=(s*.142,0,0)
        t.spin(p,[(-.018,.133),(.028,.124),(.026,.105),(-.004,.083)],alloy,12,caps=False)
        t.spin(p,[(-.011,.085),(.015,.076)],0x7F7561,10)
        t.box((s*.326,-.068,-.103),(.026,.189,.082),alloy)
    t.box((0,-.163,-.103),(.68,.028,.108),alloy)
    return t

def array(detailed):
    a=Part('Array' if detailed else 'ArrayLow')
    a.box((0,0,-.023),(1.6,.775,1.023),shell,.047 if detailed else 0)
    a.box((0,0,.494),(1.52,.696,.078),dark)
    for s in [-1,1]:
        a.box((s*.786,0,.498),(.064,.74,.105),alloy)
        a.box((s*.811,0,-.038),(.056,.67,.833),coal)
        a.box((s*.84,-.056,-.049),(.011,.204,.451),dark)
    if not detailed:return a
    for s in [-1,1]:
        # Curved waveguide flanked by the two drivers, with a fabric grille
        # whose perforations are filtered in the fragment stage.
        a.box((s*.286,0,.54),(.035,.69,.052),shell)
        a.box((0,s*.358,.536),(1.57,.041,.04),shell)
        a.box((s*.53,0,.533),(.433,.641,.013),0x232730)
        a.box((s*.848,-.032,-.048),(.032,.047,.349),alloy)
        for f in [-1,1]:
            for rear in [-1,1]:
                a.spin((s*.844,.274*f,.352*rear),[(-.018,.034),(.018,.034)],rim,6,0)
            a.box((s*.751,f*.282,-.508),(.083,.129,.091),alloy)
        a.box((s*.222,0,-.539),(.23,.385,.032),coal)
        a.box((s*.222,.109,-.561),(.15,.035,.012),alloy)
        for j in [-1,1]:
            a.spin((s*.222,-.046+j*.059,-.558),[(-.018,.044),(.012,.044)],dark,8)
        # Side linking rail and safety pins
        a.box((s*.825,.0,-.375),(.08,.78,.084),alloy)
        a.box((s*.825,.0,.328),(.08,.782,.078),shell)
    for j in [-2,-1,0,1,2]:
        a.box((0,j*.117,.534),(.465,.018,.013),0x242832)
    a.box((.59,-.212,.553),(.136,.061,.026),alloy)
    a.box((.636,-.212,.569),(.028,.044,.014),stripe)
    a.tube([(-.217,-.11,-.566),(-.215,-.148,-.706),(-.168,-.365,-.781),(.033,-.465,-.744),
            (.169,-.54,-.716),(.221,-.709,-.675),(.224,-.79,-.562)],.019,coal,6)
    return a

def led():
    # Half-metre service bay. The programmable surface follows a separate spline.
    a=Part('RearTile')
    a.box((0,0,.028),(.992,.992,.055),coal)
    for s in [-1,1]:
        a.box((s*.468,0,-.025),(.055,.99,.089),alloy)
        a.box((0,s*.469,-.025),(.884,.053,.089),shell)
        a.box((s*.251,.01,-.009),(.113,.876,.047),shell)
        a.box((s*.254,.015,-.047),(.077,.335,.04),dark)
        a.box((s*.251,.006,-.074),(.031,.241,.044),alloy)
        a.box((s*.43,.229,-.049),(.099,.094,.085),rim)
        a.box((s*.463,-.241,-.088),(.039,.135,.036),stripe)
    a.box((0,0,-.055),(.261,.87,.136),shell)
    a.box((0,.073,-.127),(.219,.377,.046),dark)
    for i in range(5):
        a.box((0,.1+i*.03,-.156),(.163,.014,.013),alloy)
    a.box((0,-.069,-.153),(.055,.034,.018),0x89C8BD)
    a.tube([(.038,-.248,-.105),(.041,-.28,-.204),(.131,-.384,-.231),
            (.134,-.568,-.249),(.062,-.69,-.194),(.028,-.764,-.106)],.015,dark,4,False)
    return a
