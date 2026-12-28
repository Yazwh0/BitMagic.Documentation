[TestMethod]
public async Task Damage_StopsAtZero()
{
    using var run = await X16Test.Code("""
        .machine CommanderX16R40
        .org $810
            lda $30         ; health
            sec
            sbc $31         ; damage
            bcs store
            lda #0
        .store:
            sta $30
            stp
        """)
        .Setup(e =>
        {
            e.Memory[0x30] = 5;
            e.Memory[0x31] = 8;
        })
        .Run();

    Assert.AreEqual(0, run.Emulator.Memory[0x30]);
}
