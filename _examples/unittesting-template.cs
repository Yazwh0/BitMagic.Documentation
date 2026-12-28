using var run = await X16Test.Template("""
    import Maths="..\..\..\..\src\maths.bmasm";
    .machine CommanderX16R40
    .org $810
        lda #@(6 * 7)
        jsr maths:double
        stp
    place code
    """).Run();
