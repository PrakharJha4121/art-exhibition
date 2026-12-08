import { catalogueContract } from "./catalogue.contract"
import { createLocalCatalogue } from "./local"

catalogueContract("local", async () => createLocalCatalogue())
