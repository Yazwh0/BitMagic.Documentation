const string Setup = """
    .machine CommanderX16R40
    .org $810
        lda #$0e        ; lower case
        jsr CHROUT
        stp
    """;

var run = await X16Test.Code(test).Booted(Setup).Run();
