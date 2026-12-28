using var run = await X16Test.Code("""
    .machine CommanderX16R40
    .org $810
        lda #'A'
        jsr CHROUT
        stp
    """).Booted().Run();
