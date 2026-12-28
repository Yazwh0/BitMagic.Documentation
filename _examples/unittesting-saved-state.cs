private static X16TestState _initialised = null!;

[ClassInitialize]
public static async Task Setup(TestContext _)
{
    using var setup = await X16Test.Template("""
        import Scheduler="..\..\..\..\src\scheduler.bmasm";
        .machine CommanderX16R40
        .org $810
            jsr scheduler:initialise
            stp
            jsr scheduler:enable_process
            stp
        place code
        """).Run();                                 // to the first stp

    _initialised = setup.SaveState();
}

[TestMethod]
public async Task EnableProcess()
{
    using var run = await X16Test.From(_initialised).Run();   // on from the first stp to the second

    run.Compare()
        .Is("scheduler:active", 1)
        .IgnoreNumericCpuFlags().IgnoreVera().IgnoreVia().IgnoreStackHistory()
        .AssertNoOtherChanges();
}
