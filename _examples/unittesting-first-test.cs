[TestMethod]
public async Task AddsTen()
{
    using var run = await X16Test.Code("""
        .machine CommanderX16R40
        .org $810
            lda #5
            clc
            adc #10
            sta total
            stp
        .total:
            .byte 0
        """).Run();

    Assert.AreEqual(15, run.Byte("total"));
}
